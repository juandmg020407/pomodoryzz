import {
  DEFAULT_APPEARANCE,
  DEFAULT_AUDIO,
  appearanceSchema,
  audioSchema,
  focusedTaskSchema,
  statsSchema,
  tasksSchema,
  timerSettingsSchema,
  timerStateSchema,
  type Appearance,
  type AudioPrefs,
} from "@/core/schemas";
import {
  advance,
  applySettings,
  createInitialState,
  durationFor,
  pause,
  remainingAt,
  reset,
  start,
  switchMode,
} from "@/core/timer/machine";
import {
  DEFAULT_SETTINGS,
  type TimerMode,
  type TimerSettings,
  type TimerState,
} from "@/core/timer/types";
import {
  addTask,
  clearCompleted,
  creditTime,
  moveTask,
  removeTask,
  renameTask,
  toggleTask,
} from "@/core/tasks/tree";
import type { Task } from "@/core/tasks/types";
import { dayKey, prune, recordCompletion } from "@/core/stats/streak";
import { DEFAULT_STATS, type StatsState } from "@/core/stats/types";
import { clampNumber } from "@/lib/security/sanitize";
import { STORAGE_KEYS, type PersistenceAdapter } from "@/lib/storage/adapter";

export interface AppState {
  /** `false` hasta que se ha leído el almacenamiento; evita parpadeos al hidratar. */
  hydrated: boolean;
  settings: TimerSettings;
  timer: TimerState;
  tasks: Task[];
  focusedTaskId: string | null;
  stats: StatsState;
  appearance: Appearance;
  audio: AudioPrefs;
  /** Último instante en el que se acreditó tiempo a la tarea enfocada. */
  lastCreditAt: number | null;
  /** Fase recién terminada; alimenta la animación del sello y el aviso sonoro. */
  lastCompletion: { mode: TimerMode; at: number; id: number } | null;
}

function initialState(): AppState {
  return {
    hydrated: false,
    settings: DEFAULT_SETTINGS,
    timer: createInitialState(DEFAULT_SETTINGS),
    tasks: [],
    focusedTaskId: null,
    stats: DEFAULT_STATS,
    appearance: DEFAULT_APPEARANCE,
    audio: DEFAULT_AUDIO,
    lastCreditAt: null,
    lastCompletion: null,
  };
}

export interface AppStore {
  getState(): AppState;
  subscribe(listener: () => void): () => void;
  /** Carga lo persistido y reconcilia un temporizador que venía corriendo. */
  hydrate(now: number): void;
  destroy(): void;

  toggleTimer(now: number): void;
  resetTimer(): void;
  selectMode(mode: TimerMode): void;
  /** Cierra la fase actual, la acredita y pasa a la siguiente. */
  completePhase(now: number): void;
  /** Suma a la tarea enfocada el tiempo transcurrido desde el último crédito. */
  creditElapsed(now: number): void;

  updateSettings(patch: Partial<TimerSettings>): void;
  setDailyGoal(goal: number): void;
  claimReward(now: number): void;

  addTask(title: string, parentId: string | null, now: number): void;
  renameTask(id: string, title: string): void;
  removeTask(id: string): void;
  toggleTask(id: string): void;
  moveTask(id: string, direction: -1 | 1): void;
  clearCompletedTasks(): void;
  focusTask(id: string | null): void;

  updateAppearance(patch: Partial<Appearance>): void;
  updateAudio(patch: Partial<AudioPrefs>): void;

  /** Borra todos los datos locales y vuelve al estado de fábrica. */
  resetEverything(): void;
}

export function createAppStore(adapter: PersistenceAdapter): AppStore {
  let state = initialState();
  const listeners = new Set<() => void>();
  let completionCounter = 0;

  function emit(): void {
    for (const listener of listeners) listener();
  }

  function set(patch: Partial<AppState>): void {
    state = { ...state, ...patch };
    emit();
  }

  /** Escribe una porción del estado y la difunde a las demás pestañas. */
  function persistTimer(): void {
    adapter.write(STORAGE_KEYS.timer, state.timer);
  }

  function persistTasks(): void {
    adapter.write(STORAGE_KEYS.tasks, state.tasks);
  }

  function persistStats(): void {
    adapter.write(STORAGE_KEYS.stats, state.stats);
  }

  /**
   * Acredita a la tarea enfocada el tiempo transcurrido desde el último crédito.
   *
   * El delta se acota por dos vías: no puede ser negativo (reloj movido hacia
   * atrás) y no puede superar lo que realmente queda de la fase en curso. Así,
   * si el portátil estuvo suspendido dos horas durante un pomodoro de 25
   * minutos, se acreditan como mucho esos 25 minutos y nunca más.
   */
  function applyCredit(now: number, capMs: number): void {
    const { focusedTaskId, lastCreditAt } = state;
    if (focusedTaskId === null || lastCreditAt === null) return;

    const delta = Math.min(Math.max(0, now - lastCreditAt), Math.max(0, capMs));
    if (delta <= 0) {
      set({ lastCreditAt: now });
      return;
    }

    set({
      tasks: creditTime(state.tasks, focusedTaskId, delta),
      lastCreditAt: now,
    });
    persistTasks();
  }

  const unsubscribeSync = adapter.subscribe((key) => {
    // Otra pestaña cambió algo: releer solo esa porción.
    switch (key) {
      case STORAGE_KEYS.timer:
        set({ timer: adapter.read(STORAGE_KEYS.timer, timerStateSchema, state.timer) });
        break;
      case STORAGE_KEYS.tasks:
        set({ tasks: adapter.read(STORAGE_KEYS.tasks, tasksSchema, state.tasks) });
        break;
      case STORAGE_KEYS.stats:
        set({ stats: adapter.read(STORAGE_KEYS.stats, statsSchema, state.stats) });
        break;
      case STORAGE_KEYS.settings:
        set({
          settings: adapter.read(
            STORAGE_KEYS.settings,
            timerSettingsSchema,
            state.settings,
          ),
        });
        break;
      case STORAGE_KEYS.focusedTask:
        set({
          focusedTaskId: adapter.read(
            STORAGE_KEYS.focusedTask,
            focusedTaskSchema,
            state.focusedTaskId,
          ),
        });
        break;
      case STORAGE_KEYS.appearance:
        set({
          appearance: adapter.read(
            STORAGE_KEYS.appearance,
            appearanceSchema,
            state.appearance,
          ),
        });
        break;
      case STORAGE_KEYS.audio:
        set({ audio: adapter.read(STORAGE_KEYS.audio, audioSchema, state.audio) });
        break;
    }
  });

  const store: AppStore = {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    hydrate(now) {
      const settings = adapter.read(
        STORAGE_KEYS.settings,
        timerSettingsSchema,
        DEFAULT_SETTINGS,
      );
      const tasks = adapter.read(STORAGE_KEYS.tasks, tasksSchema, []);
      const focusedTaskId = adapter.read(
        STORAGE_KEYS.focusedTask,
        focusedTaskSchema,
        null,
      );
      const stats = prune(
        adapter.read(STORAGE_KEYS.stats, statsSchema, DEFAULT_STATS),
        now,
      );
      const appearance = adapter.read(
        STORAGE_KEYS.appearance,
        appearanceSchema,
        DEFAULT_APPEARANCE,
      );
      const audio = adapter.read(STORAGE_KEYS.audio, audioSchema, DEFAULT_AUDIO);

      const saved = adapter.read(
        STORAGE_KEYS.timer,
        timerStateSchema,
        createInitialState(settings),
      );

      state = {
        ...state,
        hydrated: true,
        settings,
        tasks,
        // Una tarea enfocada que ya no existe deja de estarlo.
        focusedTaskId:
          focusedTaskId !== null && tasks.some((task) => task.id === focusedTaskId)
            ? focusedTaskId
            : null,
        stats,
        appearance,
        audio,
        timer: saved,
        lastCreditAt: saved.status === "running" ? now : null,
      };

      // Si el temporizador venía corriendo y su hora de fin ya pasó mientras la
      // pestaña estaba cerrada, la sesión se acredita igualmente: es lo que
      // esperaría cualquiera que cerró el portátil con un pomodoro en marcha.
      if (saved.status === "running" && saved.endsAt !== null && saved.endsAt <= now) {
        store.completePhase(saved.endsAt);
      } else {
        emit();
      }
    },

    destroy() {
      unsubscribeSync();
      listeners.clear();
    },

    toggleTimer(now) {
      const wasRunning = state.timer.status === "running";
      const timer = wasRunning ? pause(state.timer, now) : start(state.timer, now);

      // Al pausar hay que liquidar el tiempo pendiente antes de cortar el conteo.
      if (wasRunning) {
        applyCredit(now, remainingAt(state.timer, now) + state.timer.durationMs);
      }

      set({
        timer,
        lastCreditAt: wasRunning ? null : now,
      });
      persistTimer();
    },

    resetTimer() {
      set({
        timer: reset(state.timer, state.settings),
        lastCreditAt: null,
      });
      persistTimer();
    },

    selectMode(mode) {
      set({
        timer: switchMode(state.timer, mode, state.settings),
        lastCreditAt: null,
      });
      persistTimer();
    },

    completePhase(now) {
      const finished = state.timer;

      // Liquidar el tiempo que quedaba por acreditar de esta fase.
      if (finished.mode === "focus") {
        applyCredit(now, finished.durationMs);
      }

      const focusMs = finished.mode === "focus" ? finished.durationMs : 0;
      completionCounter += 1;

      set({
        stats: recordCompletion(state.stats, finished.mode, focusMs, now),
        timer: advance(finished, state.settings, now),
        lastCreditAt: null,
        lastCompletion: { mode: finished.mode, at: now, id: completionCounter },
      });

      // El nuevo ciclo puede haber arrancado solo; si es de concentración y hay
      // tarea enfocada, el conteo de tiempo se reanuda desde ya.
      if (state.timer.status === "running" && state.timer.mode === "focus") {
        set({ lastCreditAt: now });
      }

      persistTimer();
      persistStats();
    },

    creditElapsed(now) {
      if (state.timer.status !== "running" || state.timer.mode !== "focus") return;
      applyCredit(now, remainingAt(state.timer, now) + 1000);
    },

    updateSettings(patch) {
      const settings = { ...state.settings, ...patch };
      set({ settings, timer: applySettings(state.timer, settings) });
      adapter.write(STORAGE_KEYS.settings, settings);
      persistTimer();
    },

    setDailyGoal(goal) {
      const stats = {
        ...state.stats,
        dailyGoal: Math.round(clampNumber(goal, 1, 50, DEFAULT_STATS.dailyGoal)),
      };
      set({ stats });
      persistStats();
    },

    claimReward(now) {
      const today = dayKey(now);
      if (state.stats.claimedDates.includes(today)) return;

      set({
        stats: {
          ...state.stats,
          claimedDates: [...state.stats.claimedDates, today],
        },
      });
      persistStats();
    },

    addTask(title, parentId, now) {
      set({ tasks: addTask(state.tasks, title, parentId, now) });
      persistTasks();
    },

    renameTask(id, title) {
      set({ tasks: renameTask(state.tasks, id, title) });
      persistTasks();
    },

    removeTask(id) {
      const tasks = removeTask(state.tasks, id);
      const stillExists = tasks.some((task) => task.id === state.focusedTaskId);

      set({
        tasks,
        focusedTaskId: stillExists ? state.focusedTaskId : null,
        lastCreditAt: stillExists ? state.lastCreditAt : null,
      });
      persistTasks();
      adapter.write(STORAGE_KEYS.focusedTask, state.focusedTaskId);
    },

    toggleTask(id) {
      set({ tasks: toggleTask(state.tasks, id) });
      persistTasks();
    },

    moveTask(id, direction) {
      set({ tasks: moveTask(state.tasks, id, direction) });
      persistTasks();
    },

    clearCompletedTasks() {
      const tasks = clearCompleted(state.tasks);
      const stillExists = tasks.some((task) => task.id === state.focusedTaskId);

      set({ tasks, focusedTaskId: stillExists ? state.focusedTaskId : null });
      persistTasks();
      adapter.write(STORAGE_KEYS.focusedTask, state.focusedTaskId);
    },

    focusTask(id) {
      const now = Date.now();

      // Liquidar lo acumulado en la tarea anterior antes de mover el foco, o su
      // tiempo acabaría cargándose a la tarea nueva.
      if (state.timer.status === "running" && state.timer.mode === "focus") {
        applyCredit(now, remainingAt(state.timer, now) + 1000);
      }

      const next = id === state.focusedTaskId ? null : id;
      set({
        focusedTaskId: next,
        lastCreditAt:
          next !== null && state.timer.status === "running" ? now : null,
      });
      adapter.write(STORAGE_KEYS.focusedTask, next);
    },

    updateAppearance(patch) {
      const appearance = { ...state.appearance, ...patch };
      set({ appearance });
      adapter.write(STORAGE_KEYS.appearance, appearance);
    },

    updateAudio(patch) {
      const audio = { ...state.audio, ...patch };
      set({ audio });
      adapter.write(STORAGE_KEYS.audio, audio);
    },

    resetEverything() {
      adapter.clearAll();
      state = { ...initialState(), hydrated: true };
      emit();
    },
  };

  return store;
}

/** Duración de una fase, expuesta para los componentes de ajustes. */
export { durationFor };

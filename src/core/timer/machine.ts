import {
  DEFAULT_SETTINGS,
  type TimerMode,
  type TimerSettings,
  type TimerState,
} from "./types";

const MINUTE_MS = 60_000;

/** Duración configurada para una fase, en milisegundos. */
export function durationFor(mode: TimerMode, settings: TimerSettings): number {
  switch (mode) {
    case "focus":
      return settings.focusMinutes * MINUTE_MS;
    case "shortBreak":
      return settings.shortBreakMinutes * MINUTE_MS;
    case "longBreak":
      return settings.longBreakMinutes * MINUTE_MS;
  }
}

export function createInitialState(
  settings: TimerSettings = DEFAULT_SETTINGS,
): TimerState {
  const durationMs = durationFor("focus", settings);
  return {
    mode: "focus",
    status: "idle",
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
    roundPosition: 0,
    startedAt: null,
  };
}

/**
 * Tiempo restante en un instante dado. Nunca devuelve un valor negativo.
 *
 * Cuando el temporizador corre se calcula desde `endsAt`, de forma que el
 * resultado es correcto aunque nadie haya llamado a esta función durante horas.
 */
export function remainingAt(state: TimerState, now: number): number {
  if (state.status === "running" && state.endsAt !== null) {
    return Math.max(0, state.endsAt - now);
  }
  return Math.max(0, state.remainingMs);
}

/** Progreso de la fase actual, de 0 (recién empezada) a 1 (terminada). */
export function progressAt(state: TimerState, now: number): number {
  if (state.durationMs <= 0) return 0;
  const elapsed = state.durationMs - remainingAt(state, now);
  return Math.min(1, Math.max(0, elapsed / state.durationMs));
}

export function isExpired(state: TimerState, now: number): boolean {
  return state.status === "running" && remainingAt(state, now) <= 0;
}

/** Arranca o reanuda la fase actual anclando un nuevo instante de fin. */
export function start(state: TimerState, now: number): TimerState {
  if (state.status === "running") return state;

  const remaining = state.remainingMs > 0 ? state.remainingMs : state.durationMs;

  return {
    ...state,
    status: "running",
    endsAt: now + remaining,
    remainingMs: remaining,
    // Solo se marca el inicio si es un arranque limpio; al reanudar se conserva
    // el original para no perder la referencia de cuándo empezó la sesión.
    startedAt: state.startedAt ?? now,
  };
}

/** Congela el restante para que sobreviva a recargas y cambios de pestaña. */
export function pause(state: TimerState, now: number): TimerState {
  if (state.status !== "running") return state;

  return {
    ...state,
    status: "paused",
    endsAt: null,
    remainingMs: remainingAt(state, now),
  };
}

export function toggle(state: TimerState, now: number): TimerState {
  return state.status === "running" ? pause(state, now) : start(state, now);
}

/** Devuelve la fase actual a su duración completa sin cambiar de modo. */
export function reset(state: TimerState, settings: TimerSettings): TimerState {
  const durationMs = durationFor(state.mode, settings);
  return {
    ...state,
    status: "idle",
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
    startedAt: null,
  };
}

/**
 * Fase que toca después de la actual.
 *
 * Tras el último pomodoro de la ronda viene el descanso largo; después de
 * cualquier descanso se vuelve a concentración.
 */
export function nextMode(state: TimerState, settings: TimerSettings): TimerMode {
  if (state.mode !== "focus") return "focus";

  const completed = state.roundPosition + 1;
  return completed >= settings.cyclesBeforeLongBreak ? "longBreak" : "shortBreak";
}

/**
 * Avanza a la siguiente fase.
 *
 * `autoStart` decide si la nueva fase arranca sola: se respeta la preferencia
 * del usuario por separado para descansos y para concentración, que es la
 * combinación que la gente pide más (descansos automáticos, foco deliberado).
 */
export function advance(
  state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerState {
  const mode = nextMode(state, settings);
  const durationMs = durationFor(mode, settings);

  // La ronda se reinicia al terminar el descanso largo, no al empezarlo.
  const roundPosition =
    state.mode === "focus"
      ? (state.roundPosition + 1) % settings.cyclesBeforeLongBreak
      : state.roundPosition;

  const shouldAutoStart =
    mode === "focus" ? settings.autoStartFocus : settings.autoStartBreaks;

  const next: TimerState = {
    mode,
    status: "idle",
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
    roundPosition,
    startedAt: null,
  };

  return shouldAutoStart ? start(next, now) : next;
}

/** Cambia de fase manualmente, descartando el progreso de la actual. */
export function switchMode(
  state: TimerState,
  mode: TimerMode,
  settings: TimerSettings,
): TimerState {
  const durationMs = durationFor(mode, settings);
  return {
    ...state,
    mode,
    status: "idle",
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
    startedAt: null,
  };
}

/**
 * Reajusta un estado guardado cuando cambian las duraciones en los ajustes.
 *
 * Si el temporizador está corriendo no se toca: cambiar la duración a mitad de
 * un pomodoro sería una sorpresa desagradable. El cambio se aplica a la
 * siguiente fase.
 */
export function applySettings(
  state: TimerState,
  settings: TimerSettings,
): TimerState {
  if (state.status === "running") return state;

  const durationMs = durationFor(state.mode, settings);
  if (durationMs === state.durationMs) return state;

  return {
    ...state,
    status: "idle",
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
  };
}

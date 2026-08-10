/** Las tres fases del ciclo Pomodoro. */
export type TimerMode = "focus" | "shortBreak" | "longBreak";

export type TimerStatus = "idle" | "running" | "paused";

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  /** Pomodoros de concentración antes de un descanso largo. */
  cyclesBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  /** Sonido de aviso al terminar una fase. */
  alarmEnabled: boolean;
  alarmVolume: number;
  /** Notificación del sistema al terminar una fase. */
  notificationsEnabled: boolean;
}

/**
 * Estado del temporizador.
 *
 * La pieza clave es `endsAt`: un instante absoluto del reloj del sistema, no un
 * contador que se decrementa. Mientras corre, el tiempo restante siempre se
 * deriva de `endsAt - now`, así que da igual que el navegador estrangule los
 * timers de una pestaña en segundo plano, que el equipo se suspenda o que la
 * página se recargue: la cuenta atrás nunca se desvía del reloj real.
 */
export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  /** Instante absoluto de fin (epoch ms). Solo definido si `status` es "running". */
  endsAt: number | null;
  /** Restante congelado al pausar (ms). Solo definido si `status` no es "running". */
  remainingMs: number;
  /** Duración completa de la fase actual (ms), para calcular el progreso. */
  durationMs: number;
  /** Pomodoros completados dentro de la ronda actual (0 … cyclesBeforeLongBreak). */
  roundPosition: number;
  /** Instante en el que arrancó la fase actual, para acreditar el tiempo trabajado. */
  startedAt: number | null;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  alarmEnabled: true,
  alarmVolume: 0.6,
  notificationsEnabled: false,
};

/** Límites defendidos tanto en la UI como al validar lo que viene de disco. */
export const SETTINGS_LIMITS = {
  focusMinutes: { min: 1, max: 180 },
  shortBreakMinutes: { min: 1, max: 60 },
  longBreakMinutes: { min: 1, max: 120 },
  cyclesBeforeLongBreak: { min: 2, max: 12 },
} as const;

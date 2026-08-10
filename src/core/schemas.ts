import { z } from "zod";

import { DEFAULT_SETTINGS, SETTINGS_LIMITS } from "./timer/types";
import { MAX_TASKS, MAX_TASK_TITLE_LENGTH } from "./tasks/types";
import { DEFAULT_STATS } from "./stats/types";

/**
 * Esquemas de todo lo que se persiste.
 *
 * `localStorage` es territorio hostil: la persona usuaria puede editarlo desde
 * la consola, una extensión puede tocarlo y un XSS pasado podría haberlo
 * envenenado. Nada entra en el estado de la aplicación sin pasar por aquí, así
 * que un valor manipulado degrada a los valores por defecto en vez de provocar
 * un fallo o un bucle infinito.
 */

const limited = (limits: { min: number; max: number }) =>
  z.number().int().min(limits.min).max(limits.max);

export const timerSettingsSchema = z.object({
  focusMinutes: limited(SETTINGS_LIMITS.focusMinutes),
  shortBreakMinutes: limited(SETTINGS_LIMITS.shortBreakMinutes),
  longBreakMinutes: limited(SETTINGS_LIMITS.longBreakMinutes),
  cyclesBeforeLongBreak: limited(SETTINGS_LIMITS.cyclesBeforeLongBreak),
  autoStartBreaks: z.boolean(),
  autoStartFocus: z.boolean(),
  alarmEnabled: z.boolean(),
  alarmVolume: z.number().min(0).max(1),
  notificationsEnabled: z.boolean(),
});

/**
 * Un instante plausible: entre 2020 y ~2100.
 *
 * Descarta tanto ceros y negativos como fechas absurdas que reventarían los
 * cálculos de racha o dejarían un temporizador colgado décadas.
 */
const timestamp = z.number().int().min(1_577_836_800_000).max(4_102_444_800_000);

export const timerStateSchema = z.object({
  mode: z.enum(["focus", "shortBreak", "longBreak"]),
  status: z.enum(["idle", "running", "paused"]),
  endsAt: timestamp.nullable(),
  remainingMs: z.number().int().min(0).max(24 * 3_600_000),
  durationMs: z.number().int().min(0).max(24 * 3_600_000),
  roundPosition: z.number().int().min(0).max(SETTINGS_LIMITS.cyclesBeforeLongBreak.max),
  startedAt: timestamp.nullable(),
});

export const taskSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/),
  title: z.string().min(1).max(MAX_TASK_TITLE_LENGTH),
  parentId: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/).nullable(),
  done: z.boolean(),
  // Tope de 1000 h por tarea: cualquier cosa por encima es un dato corrupto.
  trackedMs: z.number().int().min(0).max(3_600_000_000),
  createdAt: timestamp,
  order: z.number().int().min(0).max(100_000),
});

export const tasksSchema = z.array(taskSchema).max(MAX_TASKS);

const dayRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  focusMs: z.number().int().min(0).max(86_400_000),
  completedFocus: z.number().int().min(0).max(1000),
  completedShortBreaks: z.number().int().min(0).max(1000),
  completedLongBreaks: z.number().int().min(0).max(1000),
});

export const statsSchema = z.object({
  days: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), dayRecordSchema),
  dailyGoal: z.number().int().min(1).max(50),
  claimedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(500),
});

export const focusedTaskSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/)
  .nullable();

export const appearanceSchema = z.object({
  /** Id de un fondo incluido, o `custom:<id>` para una imagen propia. */
  backgroundId: z.string().min(1).max(80).regex(/^[A-Za-z0-9_:-]+$/),
  /** Oscurecimiento del fondo, para que el texto siempre tenga contraste. */
  scrim: z.number().min(0).max(0.95),
  showSeconds: z.boolean(),
  reducedMotion: z.boolean(),
});

export const audioSchema = z.object({
  ambienceId: z.string().min(1).max(60).regex(/^[A-Za-z0-9_-]+$/).nullable(),
  ambienceVolume: z.number().min(0).max(1),
  ambiencePlaying: z.boolean(),
});

export const DEFAULT_APPEARANCE: z.infer<typeof appearanceSchema> = {
  backgroundId: "sumi-dawn",
  // Suficiente para que el texto tenga contraste sin apagar la escena. Por
  // encima de ~0.5 el fondo deja de leerse y da igual cuál esté elegido.
  scrim: 0.32,
  showSeconds: true,
  reducedMotion: false,
};

export const DEFAULT_AUDIO: z.infer<typeof audioSchema> = {
  ambienceId: null,
  ambienceVolume: 0.35,
  ambiencePlaying: false,
};

export type Appearance = z.infer<typeof appearanceSchema>;
export type AudioPrefs = z.infer<typeof audioSchema>;

/** Valores por defecto reexportados juntos, para el arranque en frío. */
export const DEFAULTS = {
  settings: DEFAULT_SETTINGS,
  stats: DEFAULT_STATS,
  appearance: DEFAULT_APPEARANCE,
  audio: DEFAULT_AUDIO,
} as const;

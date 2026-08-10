import {
  HISTORY_RETENTION_DAYS,
  emptyDay,
  type DayRecord,
  type StatsState,
  type StreakSummary,
} from "./types";

/**
 * Clave de día en hora LOCAL.
 *
 * No se usa `toISOString`, que convierte a UTC: para alguien en Madrid, un
 * pomodoro a las 00:30 pertenece al día que acaba de empezar, no al anterior.
 */
export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Desplaza una clave de día un número de días, respetando cambios de mes y DST. */
export function shiftDayKey(key: string, deltaDays: number): string {
  const [year, month, day] = key.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return key;
  // Mediodía como hora base: los saltos de horario de verano nunca cruzan la
  // frontera del día desde las 12:00.
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  date.setDate(date.getDate() + deltaDays);
  return dayKey(date.getTime());
}

/** Días transcurridos entre dos claves, ignorando la hora. */
export function daysBetween(from: string, to: string): number {
  const parse = (key: string): number => {
    const [year, month, day] = key.split("-").map(Number);
    if (year === undefined || month === undefined || day === undefined) return 0;
    return new Date(year, month - 1, day, 12, 0, 0, 0).getTime();
  };
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}

/** Un día cuenta para la racha si tiene al menos un pomodoro de concentración. */
function counts(record: DayRecord | undefined): boolean {
  return record !== undefined && record.completedFocus > 0;
}

/**
 * Calcula la racha actual y la más larga del historial.
 *
 * La racha actual no se rompe hasta que pasa un día entero sin actividad: si
 * hoy todavía no se ha hecho ningún pomodoro pero ayer sí, la cadena sigue viva
 * y da margen para mantenerla.
 */
export function computeStreak(stats: StatsState, now: number): StreakSummary {
  const today = dayKey(now);
  const activeToday = counts(stats.days[today]);

  let current = 0;
  let cursor = activeToday ? today : shiftDayKey(today, -1);

  while (counts(stats.days[cursor])) {
    current += 1;
    cursor = shiftDayKey(cursor, -1);
  }

  const activeDays = Object.keys(stats.days)
    .filter((key) => counts(stats.days[key]))
    .sort();

  let longest = 0;
  let run = 0;
  let previous: string | null = null;

  for (const day of activeDays) {
    run = previous !== null && daysBetween(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return { current, longest: Math.max(longest, current), activeToday };
}

/** Registro de hoy, creado vacío si aún no existe. */
export function dayOf(stats: StatsState, now: number): DayRecord {
  const key = dayKey(now);
  return stats.days[key] ?? emptyDay(key);
}

/** Acredita una fase terminada en el historial del día correspondiente. */
export function recordCompletion(
  stats: StatsState,
  mode: "focus" | "shortBreak" | "longBreak",
  focusMs: number,
  now: number,
): StatsState {
  const key = dayKey(now);
  const day = stats.days[key] ?? emptyDay(key);

  const updated: DayRecord = {
    ...day,
    focusMs: day.focusMs + (mode === "focus" ? Math.max(0, focusMs) : 0),
    completedFocus: day.completedFocus + (mode === "focus" ? 1 : 0),
    completedShortBreaks:
      day.completedShortBreaks + (mode === "shortBreak" ? 1 : 0),
    completedLongBreaks: day.completedLongBreaks + (mode === "longBreak" ? 1 : 0),
  };

  return prune({ ...stats, days: { ...stats.days, [key]: updated } }, now);
}

/** Elimina el historial más antiguo que el periodo de retención. */
export function prune(stats: StatsState, now: number): StatsState {
  const cutoff = shiftDayKey(dayKey(now), -HISTORY_RETENTION_DAYS);

  const days: Record<string, DayRecord> = {};
  for (const [key, record] of Object.entries(stats.days)) {
    if (key >= cutoff) days[key] = record;
  }

  return {
    ...stats,
    days,
    claimedDates: stats.claimedDates.filter((date) => date >= cutoff),
  };
}

/** Serie de los últimos `count` días, del más antiguo al más reciente. */
export function recentDays(
  stats: StatsState,
  count: number,
  now: number,
): DayRecord[] {
  const today = dayKey(now);
  return Array.from({ length: count }, (_, index) => {
    const key = shiftDayKey(today, index - count + 1);
    return stats.days[key] ?? emptyDay(key);
  });
}

export function goalProgress(
  stats: StatsState,
  now: number,
): { done: number; goal: number; ratio: number; reached: boolean } {
  const done = dayOf(stats, now).completedFocus;
  const goal = Math.max(1, stats.dailyGoal);
  return {
    done,
    goal,
    ratio: Math.min(1, done / goal),
    reached: done >= goal,
  };
}

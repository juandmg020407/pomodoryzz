/** Resumen de un día concreto, indexado por fecha local `YYYY-MM-DD`. */
export interface DayRecord {
  date: string;
  /** Milisegundos de concentración acreditados ese día. */
  focusMs: number;
  completedFocus: number;
  completedShortBreaks: number;
  completedLongBreaks: number;
}

export interface StatsState {
  /** Historial por fecha. Se poda para no crecer sin límite. */
  days: Record<string, DayRecord>;
  /** Meta diaria de pomodoros; al alcanzarla se desbloquea la recompensa del día. */
  dailyGoal: number;
  /** Fechas en las que ya se recogió la recompensa, para no repetir la animación. */
  claimedDates: string[];
}

export interface StreakSummary {
  current: number;
  longest: number;
  /** `true` si hoy ya cuenta para la racha. */
  activeToday: boolean;
}

export const DEFAULT_DAILY_GOAL = 8;

/** Un año de historial es de sobra para las gráficas y mantiene el storage pequeño. */
export const HISTORY_RETENTION_DAYS = 400;

export function emptyDay(date: string): DayRecord {
  return {
    date,
    focusMs: 0,
    completedFocus: 0,
    completedShortBreaks: 0,
    completedLongBreaks: 0,
  };
}

export const DEFAULT_STATS: StatsState = {
  days: {},
  dailyGoal: DEFAULT_DAILY_GOAL,
  claimedDates: [],
};

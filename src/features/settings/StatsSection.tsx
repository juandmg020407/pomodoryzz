"use client";

import { useMemo } from "react";

import { dayOf, recentDays } from "@/core/stats/streak";
import { formatTracked, formatWeekday } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useAppSelector } from "@/lib/store/provider";
import { useNow } from "@/lib/time/useNow";

const DAYS_SHOWN = 7;

/** Resumen de actividad: cifras del día y barras de la última semana. */
export function StatsSection() {
  const { t, locale } = useI18n();
  const stats = useAppSelector((state) => state.stats);
  const hydrated = useAppSelector((state) => state.hydrated);
  const now = useNow();

  const today = useMemo(() => dayOf(stats, now), [stats, now]);
  const week = useMemo(() => recentDays(stats, DAYS_SHOWN, now), [stats, now]);

  const peak = Math.max(1, ...week.map((day) => day.completedFocus));
  const weekTotal = week.reduce((sum, day) => sum + day.completedFocus, 0);

  if (!hydrated) {
    return <p className="text-xs text-[var(--text-faint)]">{t.common.loading}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Metric
          label={t.stats.focusTime}
          value={formatTracked(today.focusMs, {
            hours: t.common.hours,
            minutes: t.common.minutes,
          })}
        />
        <Metric label={t.stats.sessions} value={String(today.completedFocus)} />
        <Metric
          label={t.stats.shortBreaks}
          value={String(today.completedShortBreaks)}
        />
        <Metric
          label={t.stats.longBreaks}
          value={String(today.completedLongBreaks)}
        />
      </div>

      {weekTotal === 0 ? (
        <p className="text-xs text-[var(--text-faint)]">{t.stats.noData}</p>
      ) : (
        <figure className="space-y-2">
          <figcaption className="eyebrow">{t.stats.week}</figcaption>
          <div
            className="flex h-20 items-end gap-1.5"
            role="img"
            aria-label={t.stats.ariaChart}
          >
            {week.map((day, index) => {
              const isToday = index === week.length - 1;
              const height = (day.completedFocus / peak) * 100;

              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-[1px] transition-[height] duration-500"
                      style={{
                        // Un mínimo visible marca los días sin actividad, que
                        // en una racha son tan informativos como los llenos.
                        height: `${Math.max(height, day.completedFocus > 0 ? 8 : 2)}%`,
                        background: isToday
                          ? "var(--accent)"
                          : day.completedFocus > 0
                            ? "color-mix(in oklab, var(--accent) 45%, transparent)"
                            : "var(--paper-2)",
                      }}
                      title={`${day.date}: ${day.completedFocus}`}
                    />
                  </div>
                  <span className="text-[0.5625rem] text-[var(--text-faint)]">
                    {formatWeekday(day.date, locale)}
                  </span>
                </div>
              );
            })}
          </div>
        </figure>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[2px] border border-[var(--paper-edge)] bg-[var(--paper-1)] px-3 py-2">
      <p className="text-[0.625rem] tracking-[0.12em] text-[var(--text-faint)] uppercase">
        {label}
      </p>
      <p className="display mt-0.5 text-lg tabular-nums text-[var(--text-strong)]">
        {value}
      </p>
    </div>
  );
}

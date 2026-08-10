"use client";

import { useMemo } from "react";

import { computeStreak, dayKey, dayOf, goalProgress } from "@/core/stats/streak";
import { HankoSeal } from "@/components/hanko/HankoSeal";
import { interpolate } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";
import { useNow } from "@/lib/time/useNow";

/** Más sellos que esto en una fila se vuelven ilegibles; el resto se resume. */
const MAX_VISIBLE_SEALS = 12;

export function ChallengePanel() {
  const { t } = useI18n();
  const actions = useActions();
  const stats = useAppSelector((state) => state.stats);
  const lastCompletion = useAppSelector((state) => state.lastCompletion);

  // El reloj compartido, en lugar de `Date.now()` en el render: así el panel
  // también se refresca solo al cruzar la medianoche, sin recargar la página.
  const now = useNow();

  const { done, goal, ratio, reached } = useMemo(
    () => goalProgress(stats, now),
    [stats, now],
  );
  const streak = useMemo(() => computeStreak(stats, now), [stats, now]);
  const today = useMemo(() => dayOf(stats, now), [stats, now]);
  const claimed = stats.claimedDates.includes(dayKey(now));

  const visibleSeals = Math.min(today.completedFocus, MAX_VISIBLE_SEALS);
  const emptySlots = Math.max(0, Math.min(goal, MAX_VISIBLE_SEALS) - visibleSeals);
  // El sello recién estampado se anima una sola vez.
  const freshIndex =
    lastCompletion?.mode === "focus" ? visibleSeals - 1 : -1;

  return (
    <section className="px-1" aria-labelledby="challenge-heading">
      <header className="flex items-baseline justify-between gap-3 pb-3">
        <h2 id="challenge-heading" className="eyebrow">
          {t.challenge.title}
        </h2>
        <span className="kanji text-sm text-[var(--text-faint)]">
          {t.challenge.kanji}
        </span>
      </header>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-[var(--text-muted)]">{t.challenge.goal}</span>
        <span className="text-xs tabular-nums text-[var(--text)]">
          {interpolate(t.challenge.progress, { done, goal })}
        </span>
      </div>

      {/* Barra de progreso como una pincelada corta. */}
      <div
        className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[var(--paper-2)]"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-label={t.challenge.goal}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${ratio * 100}%`,
            background:
              "linear-gradient(90deg, color-mix(in oklab, var(--accent) 60%, transparent), var(--accent-bright))",
          }}
        />
      </div>

      {/* El rollo de sellos del día. */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {Array.from({ length: visibleSeals }, (_, index) => (
          <HankoSeal
            key={`seal-${index}`}
            size={24}
            fresh={index === freshIndex}
            // Cada sello cae con un ángulo distinto, pero siempre el mismo para
            // la misma posición: la irregularidad no debe bailar en cada render.
            tilt={-6 + ((index * 37) % 11)}
            title={t.challenge.todaySeals}
          />
        ))}
        {Array.from({ length: emptySlots }, (_, index) => (
          <HankoSeal key={`empty-${index}`} size={24} empty />
        ))}
        {today.completedFocus > MAX_VISIBLE_SEALS && (
          <span className="text-xs tabular-nums text-[var(--text-faint)]">
            +{today.completedFocus - MAX_VISIBLE_SEALS}
          </span>
        )}
      </div>

      {reached ? (
        claimed ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-[var(--color-kin)]">
            <HankoSeal glyph="達" size={20} tilt={-3} />
            {t.challenge.claimed}
          </p>
        ) : (
          <button
            onClick={() => {
              actions.claimReward(Date.now());
            }}
            className="mt-3 w-full rounded-[2px] border border-[color-mix(in_oklab,var(--color-kin)_55%,transparent)] bg-[color-mix(in_oklab,var(--color-kin)_12%,transparent)] py-2 text-xs uppercase tracking-[0.2em] text-[var(--color-kin)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-kin)_24%,transparent)]"
          >
            {t.challenge.claim}
          </button>
        )
      ) : (
        <p className="mt-3 text-xs text-[var(--text-faint)]">
          {interpolate(t.challenge.remaining, { count: goal - done })}
        </p>
      )}

      {/* Racha */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--paper-edge)] pt-3">
        <div className="flex items-baseline gap-2">
          <span className="eyebrow">{t.challenge.streak}</span>
          <span className="display text-lg tabular-nums text-[var(--text-strong)]">
            {streak.current}
          </span>
          <span className="text-xs text-[var(--text-faint)]">
            {t.challenge.streakDays}
          </span>
        </div>
        {streak.longest > 0 && (
          <span
            className="text-[0.6875rem] tabular-nums text-[var(--text-faint)]"
            title={t.challenge.longestStreak}
          >
            {t.challenge.longestStreak}: {streak.longest}
          </span>
        )}
      </div>
    </section>
  );
}

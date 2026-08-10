"use client";

import { useState } from "react";

import { BackgroundLayer } from "@/components/backgrounds/BackgroundLayer";
import { EnsoRing } from "@/components/enso/EnsoRing";
import { ChallengePanel } from "@/features/challenge/ChallengePanel";
import { SettingsPanel } from "@/features/settings/SettingsPanel";
import { TaskPanel } from "@/features/tasks/TaskPanel";
import { formatClock, formatCountdown } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";
import type { TimerMode } from "@/core/timer/types";

import { PictureInPictureButton } from "./PictureInPictureButton";
import { useAmbience, usePhaseAlerts } from "./usePhaseAlerts";
import { useTimerEngine } from "./useTimerEngine";

const MODES: TimerMode[] = ["focus", "shortBreak", "longBreak"];

export function TimerStage() {
  const { t, locale } = useI18n();
  const actions = useActions();

  const timer = useAppSelector((state) => state.timer);
  const settings = useAppSelector((state) => state.settings);
  const showSeconds = useAppSelector((state) => state.appearance.showSeconds);
  const reducedMotion = useAppSelector((state) => state.appearance.reducedMotion);
  const hydrated = useAppSelector((state) => state.hydrated);

  const runtime = useTimerEngine();
  usePhaseAlerts();
  useAmbience();

  const [settingsOpen, setSettingsOpen] = useState(false);

  const running = timer.status === "running";
  const label = t.timer[timer.mode];
  const kanji =
    timer.mode === "focus"
      ? t.timer.focusKanji
      : timer.mode === "shortBreak"
        ? t.timer.shortBreakKanji
        : t.timer.longBreakKanji;

  return (
    <section
      id="top"
      data-mode={timer.mode}
      data-reduced-motion={reducedMotion}
      className="relative flex min-h-[100svh] flex-col"
    >
      <BackgroundLayer />

      {/* ---------------------------------------------------------------- */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="flex items-baseline gap-2.5">
          <span className="kanji text-lg text-[var(--accent)]">墨</span>
          <span className="display text-base tracking-wide text-[var(--text-strong)]">
            {t.brand.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Recuento de fases de la sesión: tres cifras discretas. */}
          <div className="mr-2 hidden items-center gap-3 text-[0.6875rem] tabular-nums text-[var(--text-faint)] sm:flex">
            <span title={t.timer.round}>
              {t.timer.cycle} {timer.roundPosition + 1}/{settings.cyclesBeforeLongBreak}
            </span>
          </div>

          <PictureInPictureButton />

          <button
            onClick={() => {
              setSettingsOpen(true);
            }}
            aria-label={t.settings.open}
            title={t.settings.open}
            className="grid h-9 w-9 place-items-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:bg-[var(--paper-2)] hover:text-[var(--text-strong)]"
          >
            <span className="kanji text-sm">設</span>
          </button>
        </div>
      </header>

      {/* ---------------------------------------------------------------- */}
      <div className="relative z-10 grid flex-1 grid-cols-1 items-stretch gap-8 px-5 pb-10 sm:px-8 lg:grid-cols-[1fr_minmax(320px,25vw)] lg:gap-12 lg:px-12">
        {/* Columna del temporizador. Se desplaza a la izquierda a propósito:
            centrarlo dejaría la composición simétrica y muerta. */}
        <div className="relative flex flex-col items-center justify-center gap-8 lg:items-start lg:pl-[6%]">
          {/* Cartela vertical, como el título lateral de una caligrafía. */}
          <span
            className="tategaki absolute top-1/2 left-0 hidden -translate-y-1/2 text-xs text-[var(--text-faint)] xl:block"
            aria-hidden="true"
          >
            {kanji}
          </span>

          <ModeTabs current={timer.mode} />

          <div className="relative">
            <EnsoRing
              progress={runtime.progress}
              animate={!reducedMotion}
              className="h-[clamp(17rem,45vh,30rem)] w-[clamp(17rem,45vh,30rem)]"
            >
              <div className="flex flex-col items-center gap-1">
                <span
                  className="timer-digits text-[clamp(3rem,8.5vw,6rem)] leading-none"
                  role="timer"
                  aria-live="off"
                >
                  {formatCountdown(runtime.remainingMs, showSeconds)}
                </span>
                <span className="eyebrow mt-2">{label}</span>
              </div>
            </EnsoRing>
          </div>

          <div className="flex flex-col items-center gap-4 lg:items-start">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  actions.toggleTimer(Date.now());
                }}
                className="relative inline-flex items-center justify-center rounded-[3px] border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] px-11 py-3.5 text-sm font-medium tracking-[0.34em] text-[var(--text-strong)] uppercase shadow-[0_10px_38px_rgb(7_6_5_/_0.5)] transition-all duration-300 hover:border-[var(--accent-bright)] hover:bg-[color-mix(in_oklab,var(--accent)_26%,transparent)] hover:tracking-[0.4em] active:scale-[0.985]"
              >
                {running
                  ? t.timer.pause
                  : timer.remainingMs < timer.durationMs
                    ? t.timer.resume
                    : t.timer.start}
              </button>

              <button
                onClick={() => {
                  actions.resetTimer();
                }}
                aria-label={t.timer.reset}
                title={t.timer.reset}
                className="grid h-11 w-11 place-items-center rounded-[2px] border border-[var(--paper-edge)] text-[var(--text-faint)] transition-colors hover:border-[var(--paper-light)] hover:text-[var(--text-strong)]"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M13.5 8a5.5 5.5 0 1 1-1.7-3.97" />
                  <path d="M13.6 2.2v3.1h-3.1" />
                </svg>
              </button>

              <button
                onClick={() => {
                  actions.completePhase(Date.now());
                }}
                aria-label={t.timer.skip}
                title={t.timer.skip}
                className="grid h-11 w-11 place-items-center rounded-[2px] border border-[var(--paper-edge)] text-[var(--text-faint)] transition-colors hover:border-[var(--paper-light)] hover:text-[var(--text-strong)]"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3.5 3.5 L10 8 L3.5 12.5 Z" />
                  <path d="M12.5 3.5 v9" />
                </svg>
              </button>
            </div>

            {/* Hora de fin: el ancla al reloj real que hace exacta la cuenta. */}
            <p className="h-4 text-xs text-[var(--text-faint)]">
              {hydrated && running && runtime.endsAt !== null && (
                <>
                  {t.timer.endsAt}{" "}
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {formatClock(runtime.endsAt, locale)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Rail lateral: desafío del día arriba, tareas ocupando el resto. */}
        <aside className="shoji flex max-h-[min(78vh,52rem)] min-h-0 flex-col gap-4 overflow-hidden p-4 lg:max-h-none lg:self-center">
          <ChallengePanel />
          <div className="min-h-0 flex-1 border-t border-[var(--paper-edge)] pt-4">
            <TaskPanel />
          </div>
        </aside>
      </div>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />
    </section>
  );
}

function ModeTabs({ current }: { current: TimerMode }) {
  const { t } = useI18n();
  const actions = useActions();

  return (
    <div
      className="flex items-center gap-1 rounded-[3px] border border-[var(--paper-edge)] bg-[var(--paper-1)] p-1 backdrop-blur-md"
      role="tablist"
      aria-label={t.nav.timer}
    >
      {MODES.map((mode) => {
        const active = mode === current;
        return (
          <button
            key={mode}
            role="tab"
            aria-selected={active}
            onClick={() => {
              actions.selectMode(mode);
            }}
            className={`rounded-[2px] px-3.5 py-1.5 text-[0.6875rem] tracking-[0.16em] uppercase transition-all duration-300 sm:px-4 ${
              active
                ? "bg-[color-mix(in_oklab,var(--accent)_20%,transparent)] text-[var(--text-strong)]"
                : "text-[var(--text-faint)] hover:text-[var(--text)]"
            }`}
          >
            {t.timer[mode]}
          </button>
        );
      })}
    </div>
  );
}

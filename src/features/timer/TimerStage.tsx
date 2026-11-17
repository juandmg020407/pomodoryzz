"use client";

import { useCallback, useEffect, useState } from "react";
import { BackgroundLayer } from "@/components/backgrounds/BackgroundLayer";
import { Icon } from "@/components/ui/Icon";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { computeStreak, dayOf, recentDays } from "@/core/stats/streak";
import { nextMode } from "@/core/timer/machine";
import type { TimerMode } from "@/core/timer/types";
import { SettingsPanel } from "@/features/settings/SettingsPanel";
import { ChallengePanel } from "@/features/challenge/ChallengePanel";
import { StatsSection } from "@/features/settings/StatsSection";
import { TaskPanel } from "@/features/tasks/TaskPanel";
import { AMBIENCES } from "@/lib/audio/engine";
import {
  formatClock,
  formatCountdown,
  formatTracked,
  formatWeekday,
} from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";
import { useNow } from "@/lib/time/useNow";
import { PictureInPictureButton } from "./PictureInPictureButton";
import { useAmbience, usePhaseAlerts } from "./usePhaseAlerts";
import { useTimerEngine } from "./useTimerEngine";

const MODES: TimerMode[] = ["focus", "shortBreak", "longBreak"];
const PRESETS = [
  { key: "classic", focus: 25, rest: 5, long: 15 },
  { key: "deep", focus: 50, rest: 10, long: 30 },
  { key: "extended", focus: 90, rest: 15, long: 30 },
] as const;

export function TimerStage() {
  const { t, locale } = useI18n();
  const w = t.workspace;
  const actions = useActions();
  const timer = useAppSelector((state) => state.timer);
  const settings = useAppSelector((state) => state.settings);
  const appearance = useAppSelector((state) => state.appearance);
  const stats = useAppSelector((state) => state.stats);
  const tasks = useAppSelector((state) => state.tasks);
  const focusedId = useAppSelector((state) => state.focusedTaskId);
  const hydrated = useAppSelector((state) => state.hydrated);
  const runtime = useTimerEngine();
  const now = useNow();
  usePhaseAlerts();
  useAmbience();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [view, setView] = useState<"session" | "activity" | "guide">("session");
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const running = timer.status === "running";
  const focusedTask = tasks.find((task) => task.id === focusedId && !task.done);
  const today = dayOf(stats, now);
  const streak = computeStreak(stats, now);
  const upcoming = nextMode(timer, settings);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        settingsOpen
      )
        return;
      if (event.key === "Escape") {
        setFocusMode(false);
        return;
      }
      if (
        target instanceof HTMLElement &&
        target.closest(
          "input, textarea, select, [contenteditable=true], [role=dialog]",
        )
      )
        return;
      if (event.key.toLowerCase() === "f" && view === "session") {
        event.preventDefault();
        setFocusMode((value) => !value);
        return;
      }
      if (target instanceof HTMLElement && target.closest("button, a, summary"))
        return;
      if (event.code === "Space" && view === "session") {
        event.preventDefault();
        actions.toggleTimer(Date.now());
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [actions, settingsOpen, view]);

  useEffect(() => {
    document.title = running
      ? `${formatCountdown(runtime.remainingMs, true)} · ${t.timer[timer.mode]} — ${t.brand.name}`
      : t.meta.title;
  }, [running, runtime.remainingMs, timer.mode, t]);

  return (
    <div
      id="top"
      className={`workspace ${focusMode ? "is-focused" : ""}`}
      data-mode={timer.mode}
      data-reduced-motion={appearance.reducedMotion}
    >
      <header className="app-header">
        <a className="brand" href={`/${locale}`} aria-label={t.brand.name}>
          <span className="brand-symbol">
            <Icon name="timer" width="21" height="21" />
          </span>
          <span>
            {t.brand.name}
            <span className="brand-dot">.</span>
          </span>
        </a>
        <nav className="app-nav" aria-label={t.nav.timer}>
          {(["session", "activity", "guide"] as const).map((item) => (
            <button
              key={item}
              className={view === item ? "active" : ""}
              aria-current={view === item ? "page" : undefined}
              onClick={() => {
                setView(item);
                setFocusMode(false);
              }}
            >
              {item === "session" && (
                <Icon name="timer" width="16" height="16" />
              )}
              {item === "activity" && (
                <Icon name="chart" width="16" height="16" />
              )}
              {w[item]}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <span className="local-date">
            {hydrated
              ? new Intl.DateTimeFormat(locale, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                }).format(now)
              : "—"}
          </span>
          <button
            className="icon-button"
            aria-label={t.settings.open}
            title={t.settings.open}
            onClick={() => setSettingsOpen(true)}
          >
            <Icon name="settings" />
          </button>
        </div>
      </header>
      <main className="app-main">
        <div className="workspace-intro">
          <div>
            <p className="intro-eyebrow">
              <span />
              {w.eyebrow}
            </p>
            <h1>
              {view === "activity"
                ? w.activityTitle
                : view === "guide"
                  ? w.guide
                  : w.title}
            </h1>
            <p className="intro-subtitle">
              {view === "activity" ? w.activityBody : w.subtitle}
            </p>
          </div>
          <div className="privacy-note">
            <Icon name="leaf" width="16" height="16" />
            {w.private}
          </div>
        </div>
        {view === "guide" ? (
          <Guide onBack={() => setView("session")} />
        ) : view === "activity" ? (
          <section className="activity-view surface">
            <div className="section-heading">
              <Icon name="chart" />
              <h2>{w.weekTitle}</h2>
            </div>
            <div className="activity-columns">
              <StatsSection />
              <ChallengePanel />
            </div>
            <button className="text-button" onClick={() => setView("session")}>
              {w.back}
              <Icon name="arrow" width="16" height="16" />
            </button>
          </section>
        ) : (
          <>
            <div className="workspace-grid">
              <section className="timer-card surface" aria-label={t.nav.timer}>
                {focusMode && <BackgroundLayer />}
                <div className="timer-toolbar">
                  <span className="timer-status">
                    <span
                      className={
                        running ? "status-dot is-running" : "status-dot"
                      }
                    />
                    {timer.mode === "focus" ? w.focusStatus : w.breakStatus}
                  </span>
                  <div className="flex items-center gap-1">
                    <PictureInPictureButton />
                    <button
                      className="icon-button"
                      aria-label={focusMode ? w.exitFocus : w.focusMode}
                      title={`${w.focusMode} (F)`}
                      onClick={() => setFocusMode((value) => !value)}
                    >
                      <Icon
                        name={focusMode ? "close" : "expand"}
                        width="18"
                        height="18"
                      />
                    </button>
                  </div>
                </div>
                <div
                  className="mode-tabs"
                  role="group"
                  aria-label={t.nav.timer}
                >
                  {MODES.map((mode) => (
                    <button
                      key={mode}
                      aria-pressed={timer.mode === mode}
                      className={timer.mode === mode ? "active" : ""}
                      onClick={() => actions.selectMode(mode)}
                    >
                      {t.timer[mode]}
                    </button>
                  ))}
                </div>
                <div className="clock-wrap">
                  <svg
                    className="clock-ring"
                    viewBox="0 0 360 360"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 60 }, (_, index) => (
                      <line
                        key={index}
                        x1="180"
                        y1="8"
                        x2="180"
                        y2={index % 5 === 0 ? "16" : "12"}
                        transform={`rotate(${index * 6} 180 180)`}
                        className={
                          index % 5 === 0 ? "major-tick" : "minor-tick"
                        }
                      />
                    ))}
                    <circle cx="180" cy="180" r="153" className="ring-track" />
                    <circle
                      cx="180"
                      cy="180"
                      r="153"
                      className="ring-progress"
                      pathLength="100"
                      strokeDasharray="100"
                      strokeDashoffset={runtime.progress * 100}
                      transform="rotate(-90 180 180)"
                    />
                    <circle
                      cx="180"
                      cy="27"
                      r="4.5"
                      className="ring-tip"
                      transform={`rotate(${-runtime.progress * 360} 180 180)`}
                    />
                  </svg>
                  <div className="clock-content">
                    <span className="clock-caption">{t.timer[timer.mode]}</span>
                    <span
                      className="timer-digits"
                      role="timer"
                      aria-label={t.timer.ariaRemaining}
                      aria-live="off"
                    >
                      {formatCountdown(
                        runtime.remainingMs,
                        appearance.showSeconds,
                      )}
                    </span>
                    <span className="clock-message">
                      {timer.status === "running"
                        ? w.running
                        : timer.status === "paused"
                          ? w.paused
                          : w.ready}
                    </span>
                  </div>
                </div>
                <div className="timer-controls">
                  <button
                    className="icon-button control-secondary"
                    onClick={() => actions.resetTimer()}
                    aria-label={t.timer.reset}
                    title={t.timer.reset}
                  >
                    <Icon name="reset" />
                  </button>
                  <button
                    className="start-button"
                    onClick={() => actions.toggleTimer(Date.now())}
                  >
                    <Icon
                      name={running ? "pause" : "play"}
                      width="19"
                      height="19"
                    />
                    {running
                      ? t.timer.pause
                      : timer.status === "paused"
                        ? t.timer.resume
                        : t.timer.start}
                  </button>
                  <button
                    className="icon-button control-secondary"
                    onClick={() => actions.skipPhase(Date.now())}
                    aria-label={t.timer.skip}
                    title={t.timer.skip}
                  >
                    <Icon name="skip" />
                  </button>
                </div>
                <div className="session-indicator">
                  <span className="session-dots" aria-hidden="true">
                    {Array.from(
                      { length: settings.cyclesBeforeLongBreak },
                      (_, index) => (
                        <i
                          key={index}
                          className={
                            index < timer.roundPosition
                              ? "done"
                              : index === timer.roundPosition
                                ? "current"
                                : ""
                          }
                        />
                      ),
                    )}
                  </span>
                  <span>
                    {w.sessionLabel} {timer.roundPosition + 1} /{" "}
                    {settings.cyclesBeforeLongBreak}
                  </span>
                  <span className="indicator-divider">·</span>
                  <span>
                    {running && runtime.endsAt !== null
                      ? `${t.timer.endsAt} ${formatClock(runtime.endsAt, locale)}`
                      : `${w.next}: ${t.timer[upcoming]}`}
                  </span>
                </div>
                <div className="current-task">
                  <span className="current-task-icon">
                    <Icon
                      name={timer.mode === "focus" ? "target" : "leaf"}
                      width="19"
                      height="19"
                    />
                  </span>
                  <div>
                    <span className="current-task-label">{w.currentTask}</span>
                    <p>
                      {timer.mode !== "focus"
                        ? w.breakHint
                        : (focusedTask?.title ?? w.noTask)}
                    </p>
                  </div>
                  {focusedTask && (
                    <span className="live-task-dot" title={t.tasks.focused} />
                  )}
                </div>
                <div className="rhythm-picker">
                  <span>{w.presets}</span>
                  <div>
                    {PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        disabled={running}
                        aria-pressed={
                          settings.focusMinutes === preset.focus &&
                          settings.shortBreakMinutes === preset.rest
                        }
                        className={
                          settings.focusMinutes === preset.focus &&
                          settings.shortBreakMinutes === preset.rest
                            ? "active"
                            : ""
                        }
                        onClick={() =>
                          actions.updateSettings({
                            focusMinutes: preset.focus,
                            shortBreakMinutes: preset.rest,
                            longBreakMinutes: preset.long,
                          })
                        }
                      >
                        {w[preset.key]}
                        <span>
                          {preset.focus}/{preset.rest}
                        </span>
                      </button>
                    ))}
                    <button
                      onClick={() => setSettingsOpen(true)}
                      aria-label={w.custom}
                      title={w.custom}
                    >
                      <Icon name="settings" width="15" height="15" />
                    </button>
                  </div>
                  {running && <p className="preset-hint">{w.presetHint}</p>}
                </div>
              </section>
              <aside className="workspace-rail">
                <div className="task-card surface">
                  <TaskPanel />
                </div>
                <section
                  className="daily-card surface"
                  aria-label={t.challenge.goal}
                >
                  <div className="section-heading">
                    <span className="small-icon">
                      <Icon name="target" width="18" height="18" />
                    </span>
                    <h2>{w.today}</h2>
                    <button
                      className="icon-button"
                      title={w.goalEdit}
                      aria-label={w.goalEdit}
                      onClick={() => setSettingsOpen(true)}
                    >
                      <Icon name="edit" width="15" height="15" />
                    </button>
                  </div>
                  <p className="daily-caption">{w.todayHint}</p>
                  <div className="daily-count">
                    <strong>
                      {today.completedFocus}
                      <span> / {stats.dailyGoal}</span>
                    </strong>
                    <span>{t.challenge.pomodoros}</span>
                  </div>
                  <progress
                    className="daily-progress"
                    value={Math.min(today.completedFocus, stats.dailyGoal)}
                    max={stats.dailyGoal}
                    aria-label={t.challenge.progress
                      .replace("{done}", String(today.completedFocus))
                      .replace("{goal}", String(stats.dailyGoal))}
                  />
                  <p className="goal-hint">
                    {today.completedFocus >= stats.dailyGoal
                      ? t.challenge.reached
                      : w.goalHint}
                  </p>
                </section>
              </aside>
            </div>
            <div className="workspace-bottom">
              <AmbiencePanel />
              <section className="daily-overview surface">
                <div className="overview-heading">
                  <h2>{t.stats.today}</h2>
                  <button
                    className="text-button"
                    onClick={() => setView("activity")}
                  >
                    {w.activity}
                    <Icon name="arrow" width="15" height="15" />
                  </button>
                </div>
                <div className="overview-metrics">
                  <Metric
                    icon="timer"
                    value={formatTracked(today.focusMs, {
                      hours: t.common.hours,
                      minutes: t.common.minutes,
                    })}
                    label={t.stats.focusTime}
                  />
                  <Metric
                    icon="check"
                    value={String(today.completedFocus)}
                    label={t.stats.sessions}
                  />
                  <Metric
                    icon="flame"
                    value={String(streak.current)}
                    label={`${t.challenge.streak} · ${t.challenge.streakDays}`}
                  />
                </div>
                <WeekStrip />
              </section>
            </div>
          </>
        )}
        <footer className="app-footer">
          <span className="save-status">
            <span />
            {w.saved}
          </span>
          <div className="keyboard-hints">
            <span>
              <kbd>{w.space}</kbd> {w.toggleHint}
            </span>
            <span>
              <kbd>F</kbd> {w.focusKeyHint}
            </span>
          </div>
          <LanguageSwitcher current={locale} />
        </footer>
      </main>
      {focusMode && (
        <button className="exit-focus" onClick={() => setFocusMode(false)}>
          <Icon name="close" width="16" height="16" />
          {w.exitFocus}
          <kbd>Esc</kbd>
        </button>
      )}
      <SettingsPanel open={settingsOpen} onClose={closeSettings} />
    </div>
  );
}

function Metric({
  icon,
  value,
  label,
}: {
  icon: "timer" | "check" | "flame";
  value: string;
  label: string;
}) {
  return (
    <div className="overview-metric">
      <span>
        <Icon name={icon} width="15" height="15" />
        {label}
      </span>
      <strong>{value}</strong>
    </div>
  );
}

function WeekStrip() {
  const { t, locale } = useI18n();
  const stats = useAppSelector((state) => state.stats);
  const now = useNow();
  // El servidor desconoce la zona horaria del navegador. Hasta hidratar,
  // las etiquetas deben ser idénticas incluso a ambos lados de medianoche.
  if (now === 0) {
    return (
      <div className="week-strip" aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index}>
            <span>—</span>
            <i />
          </div>
        ))}
      </div>
    );
  }
  const week = recentDays(stats, 7, now);
  const peak = Math.max(
    stats.dailyGoal,
    ...week.map((day) => day.completedFocus),
  );
  return (
    <div className="week-strip" role="img" aria-label={t.stats.ariaChart}>
      {week.map((day, index) => (
        <div
          key={day.date}
          className={index === 6 ? "today" : ""}
          title={`${day.date}: ${day.completedFocus} ${t.challenge.pomodoros}`}
        >
          <span>{formatWeekday(day.date, locale)}</span>
          <i>
            <b style={{ width: `${(day.completedFocus / peak) * 100}%` }} />
          </i>
          <span>{day.completedFocus}</span>
        </div>
      ))}
    </div>
  );
}

function AmbiencePanel() {
  const { t, locale } = useI18n();
  const audio = useAppSelector((state) => state.audio);
  const actions = useActions();
  return (
    <section className="ambience-card surface">
      <div
        className={`ambient-art ambient-${audio.ambienceId ?? "silence"}`}
        aria-hidden="true"
      >
        <div className="ambient-sun" />
        <div className="mountain mountain-back" />
        <div className="mountain mountain-front" />
        <span className="art-caption">
          {audio.ambienceId
            ? AMBIENCES.find((item) => item.id === audio.ambienceId)?.label[
                locale
              ]
            : t.workspace.silence}
        </span>
        <span className="art-sound">
          <Icon name="sound" width="20" height="20" />
        </span>
      </div>
      <div className="ambience-content">
        <div className="section-heading">
          <h2>{t.workspace.soundTitle}</h2>
          <Icon name="sound" width="17" height="17" />
        </div>
        <p>{t.workspace.soundHint}</p>
        <div className="sound-options">
          <button
            aria-pressed={audio.ambienceId === null}
            className={audio.ambienceId === null ? "active" : ""}
            onClick={() =>
              actions.updateAudio({ ambienceId: null, ambiencePlaying: false })
            }
          >
            {t.workspace.silence}
          </button>
          {AMBIENCES.map((item) => (
            <button
              key={item.id}
              aria-pressed={audio.ambienceId === item.id}
              className={audio.ambienceId === item.id ? "active" : ""}
              onClick={() =>
                actions.updateAudio({
                  ambienceId: item.id,
                  ambiencePlaying: true,
                })
              }
            >
              {item.label[locale]}
            </button>
          ))}
        </div>
        <div className="volume-control">
          <button
            className="icon-button"
            disabled={!audio.ambienceId}
            aria-label={
              audio.ambiencePlaying
                ? t.workspace.soundPause
                : t.workspace.soundPlay
            }
            onClick={() =>
              actions.updateAudio({ ambiencePlaying: !audio.ambiencePlaying })
            }
          >
            <Icon
              name={audio.ambiencePlaying ? "pause" : "play"}
              width="15"
              height="15"
            />
          </button>
          <Icon name="volume" width="15" height="15" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={audio.ambienceVolume}
            aria-label={t.settings.ambienceVolume}
            onChange={(event) =>
              actions.updateAudio({
                ambienceVolume: Number(event.target.value),
              })
            }
          />
          <span>{Math.round(audio.ambienceVolume * 100)}%</span>
        </div>
      </div>
    </section>
  );
}

function Guide({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  return (
    <section className="guide-view">
      <div className="guide-steps">
        {t.landing.steps.map((step, index) => (
          <article key={step.title}>
            <span>0{index + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.body}</p>
          </article>
        ))}
      </div>
      <div className="guide-faq surface">
        <h2>{t.landing.faqTitle}</h2>
        {t.landing.faq.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
        <h2 className="mt-8">{t.landing.installTitle}</h2>
        <p>{t.landing.installBody}</p>
        <p>{t.landing.installFallback}</p>
      </div>
      <button className="text-button" onClick={onBack}>
        {t.workspace.back}
        <Icon name="arrow" width="16" height="16" />
      </button>
    </section>
  );
}

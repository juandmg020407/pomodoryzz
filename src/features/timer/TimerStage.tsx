"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { BackgroundLayer } from "@/components/backgrounds/BackgroundLayer";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import type { TimerMode } from "@/core/timer/types";
import { SettingsPanel } from "@/features/settings/SettingsPanel";
import { TaskPanel } from "@/features/tasks/TaskPanel";
import { AMBIENCES, isAmbienceId } from "@/lib/audio/engine";
import { formatClock, formatCountdown } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";
import { useAmbience, usePhaseAlerts } from "./usePhaseAlerts";
import { useTimerEngine } from "./useTimerEngine";

const MODES: TimerMode[] = ["focus", "shortBreak", "longBreak"];

export function TimerStage() {
  const { t, locale } = useI18n();
  const actions = useActions();
  const timer = useAppSelector((state) => state.timer);
  const appearance = useAppSelector((state) => state.appearance);
  const tasks = useAppSelector((state) => state.tasks);
  const focusedId = useAppSelector((state) => state.focusedTaskId);
  const audio = useAppSelector((state) => state.audio);
  const runtime = useTimerEngine();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const closeTasks = useCallback(() => setTasksOpen(false), []);
  const showBackground = useCallback(() => {
    setSettingsOpen(false);
    setFocusMode(true);
  }, []);
  const running = timer.status === "running";
  const started = timer.status !== "idle";
  const focusedTask = tasks.find((task) => task.id === focusedId && !task.done);
  const pendingCount = tasks.filter((task) => !task.done).length;
  usePhaseAlerts();
  useAmbience();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        settingsOpen ||
        tasksOpen
      )
        return;
      if (event.key === "Escape") {
        setFocusMode(false);
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          "input, textarea, select, [contenteditable=true], [role=dialog], dialog",
        )
      )
        return;
      if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        setFocusMode((value) => !value);
        return;
      }
      if (target instanceof HTMLElement && target.closest("button, a, summary"))
        return;
      if (event.code === "Space") {
        event.preventDefault();
        actions.toggleTimer(Date.now());
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [actions, settingsOpen, tasksOpen]);

  useEffect(() => {
    document.title = running
      ? `${formatCountdown(runtime.remainingMs, true)} · ${t.timer[timer.mode]} — ${t.brand.name}`
      : t.meta.title;
  }, [running, runtime.remainingMs, timer.mode, t]);

  return (
    <div
      id="top"
      tabIndex={-1}
      className={`simple-app ${focusMode ? "is-immersive" : ""}`}
      data-mode={timer.mode}
      data-reduced-motion={appearance.reducedMotion}
    >
      {focusMode && <BackgroundLayer />}
      <header className="simple-header">
        <a
          className="simple-brand"
          href={`/${locale}`}
          aria-label={t.brand.name}
        >
          <Image
            src="/icons/logo-mark.png"
            alt=""
            width={42}
            height={42}
            priority
            unoptimized
          />
          <span>{t.brand.name}</span>
        </a>
        <nav aria-label={t.nav.timer}>
          <button onClick={() => setTasksOpen(true)}>
            {t.tasks.title}
            {pendingCount > 0 && (
              <span className="simple-task-count">{pendingCount}</span>
            )}
          </button>
          <button onClick={() => setSettingsOpen(true)}>
            {t.simple.settings}
          </button>
        </nav>
      </header>

      <main className="simple-main">
        <h1 className="sr-only">{t.nav.timer}</h1>
        <div className="simple-modes" role="group" aria-label={t.nav.timer}>
          {MODES.map((mode) => (
            <button
              key={mode}
              aria-pressed={timer.mode === mode}
              className={timer.mode === mode ? "active" : ""}
              onClick={() => {
                if (mode !== timer.mode) actions.selectMode(mode);
              }}
            >
              {t.timer[mode]}
            </button>
          ))}
        </div>
        <div className="simple-clock">
          <span role="timer" aria-live="off" aria-label={t.timer.ariaRemaining}>
            {formatCountdown(runtime.remainingMs, appearance.showSeconds)}
          </span>
          <div
            className="simple-progress"
            role="progressbar"
            aria-label={t.timer.ariaProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(runtime.progress * 100)}
          >
            <span style={{ transform: `scaleX(${runtime.progress})` }} />
          </div>
        </div>
        <div className="simple-controls">
          <button
            className="simple-start"
            onClick={() => actions.toggleTimer(Date.now())}
          >
            <Icon name={running ? "pause" : "play"} width="19" height="19" />
            {running
              ? t.timer.pause
              : timer.status === "paused"
                ? t.timer.resume
                : t.timer.start}
          </button>
        </div>
        <div className="simple-secondary">
          {started && (
            <>
              <button onClick={() => actions.resetTimer()}>
                {t.timer.reset}
              </button>
              <span aria-hidden="true">·</span>
              <button
                title={t.timer.skip}
                onClick={() => actions.skipPhase(Date.now())}
              >
                {t.simple.skip}
              </button>
            </>
          )}
        </div>
        <p className="simple-end">
          {running && runtime.endsAt !== null
            ? `${t.timer.endsAt} ${formatClock(runtime.endsAt, locale)}`
            : ""}
        </p>
        <div className="simple-current-task">
          {focusedTask ? (
            <>
              <button
                className="task-checkbox"
                role="checkbox"
                aria-checked={false}
                aria-label={focusedTask.title}
                onClick={() => actions.toggleTask(focusedTask.id)}
              />
              <button
                className="current-task-name"
                onClick={() => setTasksOpen(true)}
              >
                {focusedTask.title}
              </button>
            </>
          ) : (
            <button
              className="simple-add-task"
              onClick={() => setTasksOpen(true)}
            >
              <Icon name="plus" width="16" height="16" />
              {t.simple.addTask}
            </button>
          )}
        </div>
      </main>

      <footer className="simple-footer">
        <div className="simple-sound">
          <Icon name="sound" width="16" height="16" />
          <select
            aria-label={t.settings.audio}
            value={audio.ambienceId ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              actions.updateAudio({
                ambienceId: isAmbienceId(value) ? value : null,
                ambiencePlaying: isAmbienceId(value),
              });
            }}
          >
            <option value="">{t.workspace.silence}</option>
            {AMBIENCES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label[locale]}
              </option>
            ))}
          </select>
          {audio.ambienceId && (
            <button
              className="icon-button"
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
          )}
        </div>
      </footer>
      {focusMode && (
        <button
          className="simple-exit icon-button"
          aria-label={t.workspace.exitFocus}
          title={t.workspace.exitFocus}
          onClick={() => setFocusMode(false)}
        >
          <Icon name="close" />
        </button>
      )}
      <Panel
        open={tasksOpen}
        title={t.tasks.title}
        closeLabel={t.common.close}
        onClose={closeTasks}
      >
        <TaskPanel />
      </Panel>
      <SettingsPanel
        open={settingsOpen}
        onClose={closeSettings}
        onShowBackground={showBackground}
      />
    </div>
  );
}

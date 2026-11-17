"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { SCENES } from "@/components/backgrounds/scenes";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ChallengePanel } from "@/features/challenge/ChallengePanel";
import { PictureInPictureButton } from "@/features/timer/PictureInPictureButton";
import { SETTINGS_LIMITS } from "@/core/timer/types";
import { AMBIENCES, type AmbienceId } from "@/lib/audio/engine";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";

import { BackgroundUploader } from "./BackgroundUploader";
import { StatsSection } from "./StatsSection";

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  onShowBackground?: () => void;
}

/**
 * Cajón lateral de ajustes.
 *
 * Se monta como un diálogo modal accesible: atrapa el foco mientras está
 * abierto, se cierra con Escape y devuelve el foco al botón que lo abrió.
 */
export function SettingsPanel({
  open,
  onClose,
  onShowBackground,
}: SettingsPanelProps) {
  const { t, locale } = useI18n();
  const actions = useActions();

  const settings = useAppSelector((state) => state.settings);
  const appearance = useAppSelector((state) => state.appearance);
  const audio = useAppSelector((state) => state.audio);
  const dailyGoal = useAppSelector((state) => state.stats.dailyGoal);

  const panelRef = useRef<HTMLDivElement>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [notificationsDenied, setNotificationsDenied] = useState(false);

  /**
   * Cierra el cajón devolviendo la confirmación de borrado a su estado inicial.
   *
   * Se hace aquí y no en un efecto que observe `open`: reaccionar al cierre con
   * un `setState` provocaría un render en cascada, y además dejaría la
   * confirmación armada durante la animación de salida.
   */
  const close = useCallback(() => {
    setConfirmingReset(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") close();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, close]);

  /** Pide permiso solo cuando se activa el interruptor, nunca al cargar. */
  async function toggleNotifications(enabled: boolean): Promise<void> {
    if (!enabled) {
      actions.updateSettings({ notificationsEnabled: false });
      return;
    }

    if (typeof Notification === "undefined") return;

    const permission =
      Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;

    if (permission === "granted") {
      actions.updateSettings({ notificationsEnabled: true });
      setNotificationsDenied(false);
    } else {
      setNotificationsDenied(true);
    }
  }

  /** Vuelca todos los datos locales a un JSON descargable. */
  function exportData(): void {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      settings,
      appearance,
      audio,
      tasks: actions.getState().tasks,
      stats: actions.getState().stats,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pomodoryzz-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-[rgb(7_6_5_/_0.55)] backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={close}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        inert={!open}
        role="dialog"
        aria-modal="true"
        aria-label={t.settings.title}
        tabIndex={-1}
        className={`settings-drawer ${open ? "is-open" : ""} shoji scrollbar-ink fixed top-0 right-0 z-50 h-full w-full max-w-[26rem] overflow-y-auto rounded-none border-y-0 border-r-0 transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        // El cajón necesita un fondo más denso que el resto de superficies
        // shoji: es una capa de lectura larga, y con la translucidez del panel
        // el contenido de la página se transparentaba tras el texto.
        style={{
          background: "#20251f",
        }}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--paper-edge)] bg-[var(--color-ink-900)] px-5 py-4 backdrop-blur-xl">
          <div className="flex items-baseline gap-2.5">
            <h2 className="display text-base text-[var(--text-strong)]">
              {t.settings.title}
            </h2>
          </div>
          <button
            onClick={close}
            aria-label={t.settings.close}
            className="grid h-8 w-8 place-items-center rounded-[2px] text-[var(--text-faint)] transition-colors hover:bg-[var(--paper-2)] hover:text-[var(--text-strong)]"
          >
            <svg
              viewBox="0 0 14 14"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 3l8 8M11 3l-8 8" />
            </svg>
          </button>
        </header>

        <div className="space-y-7 px-5 py-6">
          {/* ------------------------------------------------ Duraciones */}
          <Section title={t.settings.durations} defaultOpen>
            <NumberRow
              label={t.settings.focusMinutes}
              value={settings.focusMinutes}
              min={SETTINGS_LIMITS.focusMinutes.min}
              max={SETTINGS_LIMITS.focusMinutes.max}
              suffix={t.settings.minutes}
              onChange={(focusMinutes) => {
                actions.updateSettings({ focusMinutes });
              }}
            />
            <NumberRow
              label={t.settings.shortBreakMinutes}
              value={settings.shortBreakMinutes}
              min={SETTINGS_LIMITS.shortBreakMinutes.min}
              max={SETTINGS_LIMITS.shortBreakMinutes.max}
              suffix={t.settings.minutes}
              onChange={(shortBreakMinutes) => {
                actions.updateSettings({ shortBreakMinutes });
              }}
            />
            <NumberRow
              label={t.settings.longBreakMinutes}
              value={settings.longBreakMinutes}
              min={SETTINGS_LIMITS.longBreakMinutes.min}
              max={SETTINGS_LIMITS.longBreakMinutes.max}
              suffix={t.settings.minutes}
              onChange={(longBreakMinutes) => {
                actions.updateSettings({ longBreakMinutes });
              }}
            />
            <NumberRow
              label={t.settings.cycles}
              value={settings.cyclesBeforeLongBreak}
              min={SETTINGS_LIMITS.cyclesBeforeLongBreak.min}
              max={SETTINGS_LIMITS.cyclesBeforeLongBreak.max}
              onChange={(cyclesBeforeLongBreak) => {
                actions.updateSettings({ cyclesBeforeLongBreak });
              }}
            />
          </Section>

          {/* --------------------------------------------- Comportamiento */}
          <Section title={t.settings.behaviour}>
            <PictureInPictureButton showLabel />
            <ToggleRow
              label={t.settings.autoStartBreaks}
              checked={settings.autoStartBreaks}
              onChange={(autoStartBreaks) => {
                actions.updateSettings({ autoStartBreaks });
              }}
            />
            <ToggleRow
              label={t.settings.autoStartFocus}
              checked={settings.autoStartFocus}
              onChange={(autoStartFocus) => {
                actions.updateSettings({ autoStartFocus });
              }}
            />
            <ToggleRow
              label={t.settings.alarm}
              checked={settings.alarmEnabled}
              onChange={(alarmEnabled) => {
                actions.updateSettings({ alarmEnabled });
              }}
            />
            {settings.alarmEnabled && (
              <SliderRow
                label={t.settings.alarmVolume}
                value={settings.alarmVolume}
                onChange={(alarmVolume) => {
                  actions.updateSettings({ alarmVolume });
                }}
              />
            )}
            <ToggleRow
              label={t.settings.notifications}
              hint={
                notificationsDenied
                  ? t.settings.notificationsBlocked
                  : t.settings.notificationsHint
              }
              checked={settings.notificationsEnabled}
              onChange={(value) => {
                void toggleNotifications(value);
              }}
            />
            <NumberRow
              label={t.settings.dailyGoal}
              value={dailyGoal}
              min={1}
              max={50}
              onChange={(goal) => {
                actions.setDailyGoal(goal);
              }}
            />
          </Section>

          {/* -------------------------------------------------- Apariencia */}
          <Section title={t.settings.appearance}>
            {onShowBackground && (
              <button className="settings-preview" onClick={onShowBackground}>
                {t.simple.immersive}
              </button>
            )}
            <p className="eyebrow pb-1">{t.background.presets}</p>
            <div className="grid grid-cols-2 gap-2">
              {SCENES.map((scene) => (
                <button
                  key={scene.id}
                  onClick={() => {
                    actions.updateAppearance({ backgroundId: scene.id });
                  }}
                  aria-pressed={appearance.backgroundId === scene.id}
                  className={`group relative h-16 overflow-hidden rounded-[2px] border transition-all ${
                    appearance.backgroundId === scene.id
                      ? "border-[var(--accent)] ring-1 ring-[color-mix(in_oklab,var(--accent)_45%,transparent)]"
                      : "border-[var(--paper-edge)] hover:border-[var(--paper-light)]"
                  }`}
                >
                  <span className="absolute inset-0" aria-hidden="true">
                    {scene.render(`thumb-${scene.id}`)}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 bg-[rgb(7_6_5_/_0.72)] px-1.5 py-1 text-left text-[0.625rem] text-[var(--text)]">
                    {scene.label[locale]}
                  </span>
                </button>
              ))}
            </div>

            <BackgroundUploader />

            <SliderRow
              label={t.settings.scrim}
              value={appearance.scrim}
              max={0.9}
              onChange={(scrim) => {
                actions.updateAppearance({ scrim });
              }}
            />
            <ToggleRow
              label={t.settings.showSeconds}
              checked={appearance.showSeconds}
              onChange={(showSeconds) => {
                actions.updateAppearance({ showSeconds });
              }}
            />
            <ToggleRow
              label={t.settings.reducedMotion}
              checked={appearance.reducedMotion}
              onChange={(reducedMotion) => {
                actions.updateAppearance({ reducedMotion });
              }}
            />
          </Section>

          {/* ------------------------------------------------------ Audio */}
          <Section title={t.settings.audio}>
            <div className="flex flex-wrap gap-1.5">
              <AmbienceChip
                label={t.settings.ambienceNone}
                active={!audio.ambiencePlaying}
                onClick={() => {
                  actions.updateAudio({ ambiencePlaying: false });
                }}
              />
              {AMBIENCES.map((ambience) => (
                <AmbienceChip
                  key={ambience.id}
                  label={ambience.label[locale]}
                  active={
                    audio.ambiencePlaying && audio.ambienceId === ambience.id
                  }
                  onClick={() => {
                    actions.updateAudio({
                      ambienceId: ambience.id as AmbienceId,
                      ambiencePlaying: true,
                    });
                  }}
                />
              ))}
            </div>
            {audio.ambiencePlaying && (
              <SliderRow
                label={t.settings.ambienceVolume}
                value={audio.ambienceVolume}
                onChange={(ambienceVolume) => {
                  actions.updateAudio({ ambienceVolume });
                }}
              />
            )}
          </Section>

          {/* ----------------------------------------------- Estadísticas */}
          <Section title={t.simple.history}>
            <StatsSection />
            <ChallengePanel />
          </Section>

          {/* ------------------------------------------------------ Datos */}
          <Section title={t.settings.data}>
            <p className="text-xs leading-relaxed text-[var(--text-faint)]">
              {t.settings.dataHint}
            </p>
            <button
              onClick={exportData}
              className="w-full rounded-[2px] border border-[var(--paper-edge)] py-2 text-xs tracking-[0.16em] text-[var(--text-muted)] uppercase transition-colors hover:border-[var(--paper-light)] hover:text-[var(--text-strong)]"
            >
              {t.settings.exportData}
            </button>

            {confirmingReset ? (
              <div className="space-y-2 rounded-[2px] border border-[color-mix(in_oklab,var(--color-shu)_45%,transparent)] bg-[color-mix(in_oklab,var(--color-shu)_8%,transparent)] p-3">
                <p className="text-xs leading-relaxed text-[var(--text)]">
                  {t.settings.resetConfirm}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      actions.resetEverything();
                      setConfirmingReset(false);
                      onClose();
                    }}
                    className="flex-1 rounded-[2px] bg-[color-mix(in_oklab,var(--color-shu)_28%,transparent)] py-1.5 text-xs text-[var(--text-strong)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-shu)_45%,transparent)]"
                  >
                    {t.settings.resetConfirmAction}
                  </button>
                  <button
                    onClick={() => {
                      setConfirmingReset(false);
                    }}
                    className="flex-1 rounded-[2px] border border-[var(--paper-edge)] py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-strong)]"
                  >
                    {t.settings.cancel}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setConfirmingReset(true);
                }}
                className="w-full rounded-[2px] border border-[color-mix(in_oklab,var(--color-shu)_35%,transparent)] py-2 text-xs tracking-[0.16em] text-[color-mix(in_oklab,var(--color-shu-bright)_85%,white)] uppercase transition-colors hover:bg-[color-mix(in_oklab,var(--color-shu)_14%,transparent)]"
              >
                {t.settings.resetAll}
              </button>
            )}
          </Section>
          <LanguageSwitcher current={locale} />
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */

function Section({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="settings-section" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="space-y-4">{children}</div>
    </details>
  );
}

function NumberRow({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="text-[var(--text)]">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10);
            if (Number.isFinite(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)));
            }
          }}
          className="w-16 rounded-[2px] border border-[var(--paper-edge)] bg-[var(--paper-1)] px-2 py-1 text-right text-sm tabular-nums text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
        />
        {suffix !== undefined && (
          <span className="w-6 text-xs text-[var(--text-faint)]">{suffix}</span>
        )}
      </span>
    </label>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-sm text-[var(--text)]">
        {label}
        {hint !== undefined && (
          <span className="mt-0.5 block text-[0.6875rem] text-[var(--text-faint)]">
            {hint}
          </span>
        )}
      </span>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          onChange(!checked);
        }}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${
          checked
            ? "border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_35%,transparent)]"
            : "border-[var(--paper-edge)] bg-[var(--paper-1)]"
        }`}
      >
        <span
          className={`absolute top-[2px] h-3.5 w-3.5 rounded-full transition-all duration-200 ${
            checked
              ? "left-[18px] bg-[var(--accent-bright)]"
              : "left-[2px] bg-[var(--text-faint)]"
          }`}
        />
      </button>
    </div>
  );
}

function SliderRow({
  label,
  value,
  max = 1,
  onChange,
}: {
  label: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between text-sm text-[var(--text)]">
        {label}
        <span className="text-xs tabular-nums text-[var(--text-faint)]">
          {Math.round((value / max) * 100)}%
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={0.01}
        value={value}
        onChange={(event) => {
          onChange(Number.parseFloat(event.target.value));
        }}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-[var(--paper-2)] accent-[var(--accent)]"
      />
    </label>
  );
}

function AmbienceChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-[2px] border px-3 py-1.5 text-xs transition-colors ${
        active
          ? "border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-[var(--text-strong)]"
          : "border-[var(--paper-edge)] text-[var(--text-muted)] hover:border-[var(--paper-light)] hover:text-[var(--text)]"
      }`}
    >
      {label}
    </button>
  );
}

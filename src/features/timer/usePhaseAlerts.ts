"use client";

import { useEffect, useRef } from "react";

import {
  isAmbienceId,
  playBell,
  setAmbienceVolume,
  startAmbience,
  stopAmbience,
  unlockAudio,
} from "@/lib/audio/engine";
import { useI18n } from "@/lib/i18n/provider";
import { useAppSelector } from "@/lib/store/provider";

/**
 * Avisos al terminar cada fase: campana y notificación del sistema.
 *
 * Se dispara con el contador de `lastCompletion`, no con su marca de tiempo:
 * dos fases podrían cerrarse en el mismo milisegundo tras una reconciliación, y
 * el contador garantiza que cada cierre suena exactamente una vez.
 */
export function usePhaseAlerts(): void {
  const { t } = useI18n();
  const completion = useAppSelector((state) => state.lastCompletion);
  const settings = useAppSelector((state) => state.settings);

  const lastHandled = useRef<number | null>(null);

  useEffect(() => {
    function prepare(): void {
      unlockAudio();
      document.removeEventListener("pointerdown", prepare);
      document.removeEventListener("keydown", prepare);
    }
    document.addEventListener("pointerdown", prepare);
    document.addEventListener("keydown", prepare);
    return () => {
      document.removeEventListener("pointerdown", prepare);
      document.removeEventListener("keydown", prepare);
    };
  }, []);

  useEffect(() => {
    if (completion === null) return;
    if (lastHandled.current === completion.id) return;

    // El primer valor tras hidratar corresponde a una fase reconciliada al
    // abrir la página; no debe sonar nada retroactivamente.
    const isFirst = lastHandled.current === null;
    lastHandled.current = completion.id;
    if (isFirst && Date.now() - completion.at > 5000) return;

    if (settings.alarmEnabled) {
      playBell(
        settings.alarmVolume,
        completion.mode === "focus" ? "focus" : "break",
      );
    }

    if (
      settings.notificationsEnabled &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted" &&
      document.visibilityState === "hidden"
    ) {
      const body =
        completion.mode === "focus" ? t.timer.shortBreak : t.timer.focus;

      // La notificación solo aparece con la pestaña oculta: avisar de algo que
      // ya se está viendo en pantalla solo molesta.
      new Notification(t.brand.name, {
        body: `${t.timer[completion.mode]} → ${body}`,
        icon: "/icons/icon-192.png",
        tag: "pomodoryzz-phase",
      });
    }
  }, [
    completion,
    settings.alarmEnabled,
    settings.alarmVolume,
    settings.notificationsEnabled,
    t,
  ]);
}

/** Mantiene el ambiente sonoro alineado con las preferencias guardadas. */
export function useAmbience(): void {
  const audio = useAppSelector((state) => state.audio);
  const hydrated = useAppSelector((state) => state.hydrated);

  const playingRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;

    const shouldPlay =
      audio.ambiencePlaying &&
      audio.ambienceId !== null &&
      isAmbienceId(audio.ambienceId);

    if (!shouldPlay) {
      if (playingRef.current !== null) {
        stopAmbience();
        playingRef.current = null;
      }
      return;
    }

    const id = audio.ambienceId;
    if (id === null || !isAmbienceId(id)) return;

    if (playingRef.current !== id) {
      startAmbience(id, audio.ambienceVolume);
      playingRef.current = id;
    } else {
      // Cambiar solo el volumen no debe reiniciar el bucle de ruido.
      setAmbienceVolume(id, audio.ambienceVolume);
    }
  }, [audio.ambienceId, audio.ambiencePlaying, audio.ambienceVolume, hydrated]);

  useEffect(() => stopAmbience, []);
}

"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { EnsoRing } from "@/components/enso/EnsoRing";
import { formatCountdown } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";

import { useTimerEngine } from "./useTimerEngine";

/**
 * Saca el temporizador a una ventana flotante que se mantiene sobre las demás.
 *
 * Usa Document Picture-in-Picture, disponible hoy solo en navegadores Chromium.
 * A diferencia del PiP de vídeo, la ventana recibe un documento real, así que
 * dentro se monta un portal de React: el anillo que se ve ahí es el mismo
 * componente de la página y su botón controla el temporizador de verdad, no una
 * copia sincronizada.
 */
export function PictureInPictureButton({
  showLabel = false,
}: {
  showLabel?: boolean;
}) {
  const { t } = useI18n();
  const [pipWindow, setPipWindow] = useState<Window | null>(null);

  /*
   * La disponibilidad se lee como fuente externa en lugar de fijarla con un
   * `setState` en un efecto. `getServerSnapshot` devuelve `false`, así que el
   * HTML del servidor y el del primer render coinciden y no hay desajuste de
   * hidratación; el valor real aparece en cuanto el cliente toma el control.
   */
  const supported = useSyncExternalStore(
    () => () => undefined,
    () => "documentPictureInPicture" in window,
    () => false,
  );

  const open = useCallback(async () => {
    const api = window.documentPictureInPicture;
    if (api === undefined) return;

    try {
      const pip = await api.requestWindow({ width: 300, height: 340 });

      // El documento nace vacío: hay que llevarle los estilos de la página o
      // saldría sin tipografías, sin variables de color y sin layout.
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const css = Array.from(sheet.cssRules)
            .map((rule) => rule.cssText)
            .join("");
          const style = pip.document.createElement("style");
          style.textContent = css;
          pip.document.head.appendChild(style);
        } catch {
          // Una hoja de otro origen no deja leer sus reglas; se enlaza.
          if (sheet.href !== null) {
            const link = pip.document.createElement("link");
            link.rel = "stylesheet";
            link.href = sheet.href;
            pip.document.head.appendChild(link);
          }
        }
      }

      // Las variables de fuente viven en el <html> de la página principal.
      pip.document.documentElement.className =
        document.documentElement.className;
      pip.document.body.style.margin = "0";
      pip.document.body.style.background = "#171a17";

      pip.addEventListener("pagehide", () => {
        setPipWindow(null);
      });

      setPipWindow(pip);
    } catch {
      // El navegador puede rechazar la petición si no viene de un gesto real.
      setPipWindow(null);
    }
  }, []);

  if (!supported) return null;

  return (
    <>
      <button
        onClick={() => {
          if (pipWindow !== null) {
            pipWindow.close();
            setPipWindow(null);
            return;
          }
          void open();
        }}
        aria-label={pipWindow !== null ? t.pip.close : t.pip.open}
        title={pipWindow !== null ? t.pip.close : t.pip.hint}
        className={`${showLabel ? "flex items-center gap-2 py-2 text-sm" : "grid h-9 w-9 place-items-center"} rounded-[2px] transition-colors hover:bg-[var(--paper-2)] ${
          pipWindow !== null
            ? "text-[var(--accent)]"
            : "text-[var(--text-muted)] hover:text-[var(--text-strong)]"
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
          <rect
            x="8"
            y="8"
            width="5.5"
            height="4.5"
            rx="1"
            fill="currentColor"
          />
        </svg>
        {showLabel && (
          <span>{pipWindow !== null ? t.pip.close : t.pip.open}</span>
        )}
      </button>

      {pipWindow !== null &&
        createPortal(<PipContent />, pipWindow.document.body)}
    </>
  );
}

/** Contenido de la ventana flotante: anillo, tiempo y un único control. */
function PipContent() {
  const { t } = useI18n();
  const actions = useActions();
  const timer = useAppSelector((state) => state.timer);
  const showSeconds = useAppSelector((state) => state.appearance.showSeconds);
  const runtime = useTimerEngine();

  const running = timer.status === "running";

  return (
    <div
      data-mode={timer.mode}
      className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-[var(--color-ink-900)] p-3"
    >
      <EnsoRing progress={runtime.progress} className="h-[190px] w-[190px]">
        <div className="flex flex-col items-center">
          <span className="timer-digits text-[2.1rem] leading-none">
            {formatCountdown(runtime.remainingMs, showSeconds)}
          </span>
          <span className="eyebrow mt-1.5 text-[0.5625rem]">
            {t.timer[timer.mode]}
          </span>
        </div>
      </EnsoRing>

      <button
        onClick={() => {
          actions.toggleTimer(Date.now());
        }}
        className="w-full max-w-[190px] rounded-[2px] border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] py-2 text-[0.625rem] tracking-[0.28em] text-[var(--text-strong)] uppercase transition-colors hover:bg-[color-mix(in_oklab,var(--accent)_28%,transparent)]"
      >
        {running ? t.timer.pause : t.timer.start}
      </button>
    </div>
  );
}

/*
 * Document Picture-in-Picture todavía no está en las definiciones estándar de
 * TypeScript; se declara aquí el mínimo que la app utiliza.
 */
declare global {
  interface DocumentPictureInPicture {
    requestWindow(options?: {
      width?: number;
      height?: number;
    }): Promise<Window>;
    readonly window: Window | null;
  }

  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture;
  }
}

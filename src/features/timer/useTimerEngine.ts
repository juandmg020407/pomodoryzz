"use client";

import { useEffect, useRef, useState } from "react";

import { useActions, useAppSelector } from "@/lib/store/provider";
import type {
  TimerWorkerCommand,
  TimerWorkerEvent,
} from "@/workers/timer.worker";

export interface TimerRuntime {
  /** Milisegundos restantes, refrescados varias veces por segundo. */
  remainingMs: number;
  /** Progreso de la fase actual, de 0 a 1. */
  progress: number;
  /** Hora a la que terminará la fase, o `null` si no está corriendo. */
  endsAt: number | null;
}

/** Último pulso recibido, etiquetado con la fase a la que pertenece. */
interface Pulse {
  endsAt: number;
  remainingMs: number;
}

/**
 * Conecta el estado del temporizador con el worker que marca el ritmo.
 *
 * El worker solo emite pulsos; el valor mostrado se recalcula siempre desde
 * `endsAt`, así que un pulso perdido no introduce ningún desfase.
 *
 * El valor visible se DERIVA en cada render en lugar de sincronizarse con un
 * `setState` dentro de un efecto: mientras no haya un pulso que corresponda a
 * la fase en curso, se muestra el restante congelado del propio estado. Eso
 * evita renders en cascada y elimina el parpadeo que aparecía al cambiar de
 * fase, cuando durante un fotograma seguía visible el pulso de la anterior.
 */
export function useTimerEngine(): TimerRuntime {
  const actions = useActions();
  const timer = useAppSelector((state) => state.timer);

  const [pulse, setPulse] = useState<Pulse | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    if (typeof Worker === "undefined") return;

    const worker = new Worker(
      new URL("../../workers/timer.worker.ts", import.meta.url),
    );
    workerRef.current = worker;

    worker.addEventListener("message", (event: MessageEvent<TimerWorkerEvent>) => {
      const message = event.data;

      if (message.type === "tick") {
        setPulse({ endsAt: message.endsAt, remainingMs: message.remainingMs });
        actions.creditElapsed(message.now);
        return;
      }

      // La fase ha terminado: se cierra usando la hora exacta de vencimiento,
      // no la de llegada del mensaje, para que el histórico sea preciso.
      setPulse({ endsAt: message.endsAt, remainingMs: 0 });
      actions.completePhase(message.endsAt);
    });

    return () => {
      worker.postMessage({ type: "stop" } satisfies TimerWorkerCommand);
      worker.terminate();
      workerRef.current = null;
    };
  }, [actions]);

  // Arranca o detiene el latido. No toca el estado de React: el primer pulso
  // llega del propio worker, que responde a "start" con un tick inmediato.
  const running = timer.status === "running";
  const endsAt = timer.endsAt;

  useEffect(() => {
    const worker = workerRef.current;
    if (worker === null) return;

    if (running && endsAt !== null) {
      worker.postMessage({ type: "start", endsAt } satisfies TimerWorkerCommand);
    } else {
      worker.postMessage({ type: "stop" } satisfies TimerWorkerCommand);
    }
  }, [running, endsAt]);

  /*
   * Red de seguridad para navegadores sin Worker y para el caso en que el
   * sistema suspenda por completo la pestaña: al volver a primer plano se
   * recalcula desde el reloj real y, si la fase ya había vencido, se cierra.
   */
  useEffect(() => {
    if (!running || endsAt === null) return;

    function resync(): void {
      if (endsAt === null) return;

      const now = Date.now();
      const left = Math.max(0, endsAt - now);
      setPulse({ endsAt, remainingMs: left });

      if (left <= 0) actions.completePhase(endsAt);
    }

    document.addEventListener("visibilitychange", resync);
    window.addEventListener("focus", resync);
    const fallback = window.setInterval(resync, 1000);

    return () => {
      document.removeEventListener("visibilitychange", resync);
      window.removeEventListener("focus", resync);
      window.clearInterval(fallback);
    };
  }, [running, endsAt, actions]);

  // Solo se acepta un pulso que pertenezca a la fase actualmente en marcha.
  const live =
    running && endsAt !== null && pulse !== null && pulse.endsAt === endsAt;

  // Sin pulso válido se muestra el restante congelado del estado, que es el
  // valor correcto tanto en pausa como en el primer fotograma tras arrancar.
  const remainingMs = live ? pulse.remainingMs : timer.remainingMs;

  const progress =
    timer.durationMs > 0
      ? Math.min(1, Math.max(0, (timer.durationMs - remainingMs) / timer.durationMs))
      : 0;

  return { remainingMs, progress, endsAt };
}

/// <reference lib="webworker" />

/**
 * Latido del temporizador.
 *
 * El worker NO lleva la cuenta: la fuente de verdad es `endsAt`, un instante
 * absoluto que vive en el hilo principal. Lo único que hace aquí es emitir
 * pulsos regulares, y por eso importa que corra en un worker: los navegadores
 * estrangulan los `setInterval` de una pestaña en segundo plano hasta una vez
 * por minuto, mientras que un worker dedicado mantiene un ritmo muy superior.
 *
 * La consecuencia práctica es que el anillo sigue animándose y el aviso de fin
 * suena a tiempo aunque la pestaña esté oculta. Y aunque el navegador llegara a
 * estrangular también el worker, la cuenta seguiría siendo exacta: al volver a
 * primer plano el restante se recalcula desde `endsAt`, nunca acumulando restas.
 */

export type TimerWorkerCommand =
  | { type: "start"; endsAt: number }
  | { type: "stop" };

export type TimerWorkerEvent =
  // `endsAt` viaja de vuelta para que el hilo principal pueda descartar pulsos
  // de una fase que ya ha terminado o se ha reiniciado.
  | { type: "tick"; now: number; remainingMs: number; endsAt: number }
  | { type: "expired"; now: number; endsAt: number };

const TICK_MS = 200;

let intervalId: ReturnType<typeof setInterval> | null = null;
let endsAt: number | null = null;

function stop(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  endsAt = null;
}

function tick(): void {
  if (endsAt === null) return;

  const deadline = endsAt;
  const now = Date.now();
  const remainingMs = Math.max(0, deadline - now);

  if (remainingMs <= 0) {
    stop();
    self.postMessage({
      type: "expired",
      now,
      endsAt: deadline,
    } satisfies TimerWorkerEvent);
    return;
  }

  self.postMessage({
    type: "tick",
    now,
    remainingMs,
    endsAt: deadline,
  } satisfies TimerWorkerEvent);
}

self.addEventListener("message", (event: MessageEvent<TimerWorkerCommand>) => {
  const command = event.data;

  switch (command.type) {
    case "start": {
      stop();
      endsAt = command.endsAt;
      // Un pulso inmediato evita hasta 200 ms de dígito congelado al arrancar.
      tick();
      if (endsAt !== null) intervalId = setInterval(tick, TICK_MS);
      break;
    }
    case "stop": {
      stop();
      break;
    }
  }
});

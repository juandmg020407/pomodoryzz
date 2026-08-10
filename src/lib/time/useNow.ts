"use client";

import { useSyncExternalStore } from "react";

/**
 * Reloj compartido para la interfaz.
 *
 * Leer `Date.now()` directamente durante el render es una función impura: dos
 * renders con el mismo estado darían resultados distintos, y React puede
 * renderizar varias veces antes de pintar. Este hook expone el tiempo como una
 * fuente externa, que es la forma correcta de consumir algo que cambia por su
 * cuenta.
 *
 * El valor se redondea a intervalos de 30 segundos para que la instantánea sea
 * estable entre llamadas consecutivas —requisito de `useSyncExternalStore`— y
 * para no provocar renders continuos. Es resolución de sobra para lo que
 * depende de él: la fecha del día, las rachas y los totales diarios. La cuenta
 * atrás no usa este reloj; tiene el suyo, alimentado por el worker.
 */

const GRANULARITY_MS = 30_000;

const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  // Un único intervalo para todos los componentes suscritos.
  intervalId ??= setInterval(() => {
    for (const notify of listeners) notify();
  }, GRANULARITY_MS);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): number {
  return Math.floor(Date.now() / GRANULARITY_MS) * GRANULARITY_MS;
}

/**
 * En el servidor no hay reloj que compartir: devolver 0 mantiene el HTML
 * estable y, tras hidratar, el valor real llega en el primer render de cliente.
 */
function getServerSnapshot(): number {
  return 0;
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

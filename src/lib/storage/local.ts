import type { ZodType } from "zod";

import {
  STORAGE_KEYS,
  type PersistenceAdapter,
  type StorageKey,
} from "./adapter";

/** Canal por el que las pestañas abiertas se avisan de los cambios. */
const CHANNEL_NAME = "pomodoryzz:sync";

/**
 * Tope por entrada. `localStorage` ronda los 5 MB por origen y la app guarda
 * texto: si algo se acerca a este tamaño es un error, no un uso legítimo.
 */
const MAX_ENTRY_BYTES = 512 * 1024;

const ALL_KEYS = Object.values(STORAGE_KEYS);

function isStorageKey(value: string | null): value is StorageKey {
  return value !== null && (ALL_KEYS as string[]).includes(value);
}

/**
 * Persistencia sobre `localStorage`, con validación al leer y difusión de
 * cambios a las demás pestañas.
 *
 * Todos los accesos van dentro de `try/catch`: en modo privado de algunos
 * navegadores, con el almacenamiento bloqueado por política o con la cuota
 * llena, `localStorage` lanza. La app debe seguir funcionando —perdiendo la
 * persistencia, no la sesión— en vez de romperse.
 */
export function createLocalAdapter(): PersistenceAdapter {
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel(CHANNEL_NAME)
      : null;

  return {
    read<T>(key: StorageKey, schema: ZodType<T>, fallback: T): T {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === null) return fallback;
        if (raw.length > MAX_ENTRY_BYTES) return fallback;

        const parsed: unknown = JSON.parse(raw);
        const result = schema.safeParse(parsed);

        // Un dato que no valida se descarta en silencio y se sustituye por el
        // valor por defecto: es preferible perder una preferencia a arrastrar
        // un estado corrupto por toda la aplicación.
        return result.success ? result.data : fallback;
      } catch {
        return fallback;
      }
    },

    write(key: StorageKey, value: unknown): void {
      try {
        const serialized = JSON.stringify(value);
        if (serialized.length > MAX_ENTRY_BYTES) return;

        window.localStorage.setItem(key, serialized);
        channel?.postMessage({ key });
      } catch {
        // Cuota llena o almacenamiento bloqueado: la sesión en curso sigue viva
        // en memoria, solo se pierde la persistencia.
      }
    },

    remove(key: StorageKey): void {
      try {
        window.localStorage.removeItem(key);
        channel?.postMessage({ key });
      } catch {
        /* nada que hacer */
      }
    },

    subscribe(listener: (key: StorageKey) => void): () => void {
      const onMessage = (event: MessageEvent<unknown>): void => {
        const data = event.data;
        if (
          typeof data === "object" &&
          data !== null &&
          "key" in data &&
          isStorageKey((data as { key: unknown }).key as string | null)
        ) {
          listener((data as { key: StorageKey }).key);
        }
      };

      // Respaldo para navegadores sin BroadcastChannel: el evento `storage`
      // solo se dispara en las OTRAS pestañas, que es justo lo que interesa.
      const onStorage = (event: StorageEvent): void => {
        if (isStorageKey(event.key)) listener(event.key);
      };

      channel?.addEventListener("message", onMessage);
      window.addEventListener("storage", onStorage);

      return () => {
        channel?.removeEventListener("message", onMessage);
        window.removeEventListener("storage", onStorage);
      };
    },

    clearAll(): void {
      for (const key of ALL_KEYS) {
        try {
          window.localStorage.removeItem(key);
        } catch {
          /* nada que hacer */
        }
      }
      channel?.postMessage({ key: STORAGE_KEYS.settings });
    },
  };
}

/**
 * Adaptador inerte para el renderizado en servidor, donde no hay `window`.
 * Devuelve siempre los valores por defecto y descarta las escrituras.
 */
export function createNullAdapter(): PersistenceAdapter {
  return {
    read: (_key, _schema, fallback) => fallback,
    write: () => undefined,
    remove: () => undefined,
    subscribe: () => () => undefined,
    clearAll: () => undefined,
  };
}

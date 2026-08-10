import type { ZodType } from "zod";

/**
 * Claves de almacenamiento, con espacio de nombres y versión.
 *
 * La versión en la clave permite cambiar la forma de los datos en el futuro sin
 * chocar con lo que ya hay guardado en los navegadores de la gente.
 */
export const STORAGE_KEYS = {
  settings: "pomodoryzz:v1:settings",
  timer: "pomodoryzz:v1:timer",
  tasks: "pomodoryzz:v1:tasks",
  focusedTask: "pomodoryzz:v1:focused-task",
  stats: "pomodoryzz:v1:stats",
  appearance: "pomodoryzz:v1:appearance",
  audio: "pomodoryzz:v1:audio",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Contrato de persistencia.
 *
 * La aplicación nunca habla con `localStorage` directamente: habla con esta
 * interfaz. Hoy la implementa el navegador; el día que haya cuentas de usuario,
 * una implementación contra el backend se enchufa sin tocar la lógica de
 * dominio ni los componentes.
 */
export interface PersistenceAdapter {
  /** Lee y valida. Si el dato no existe o no pasa el esquema, devuelve `fallback`. */
  read<T>(key: StorageKey, schema: ZodType<T>, fallback: T): T;
  write(key: StorageKey, value: unknown): void;
  remove(key: StorageKey): void;
  /** Notifica cambios hechos en OTRAS pestañas del mismo navegador. */
  subscribe(listener: (key: StorageKey) => void): () => void;
  /** Borra todo lo que la aplicación haya guardado. */
  clearAll(): void;
}

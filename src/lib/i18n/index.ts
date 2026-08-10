import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { en } from "./dictionaries/en";
import { es, type Dictionary } from "./dictionaries/es";

const DICTIONARIES: Record<Locale, Dictionary> = { es, en };

/**
 * Diccionario de un idioma.
 *
 * Los diccionarios se importan estáticamente porque son pequeños y el
 * bundler los divide por ruta. Cargarlos con `import()` dinámico obligaría a
 * que cada componente que necesita un texto fuese asíncrono.
 */
export function getDictionary(locale: string): Dictionary {
  return isLocale(locale) ? DICTIONARIES[locale] : DICTIONARIES[DEFAULT_LOCALE];
}

/**
 * Sustituye marcadores `{clave}` por sus valores.
 *
 * Se limita a interpolación literal: los valores se insertan como texto en el
 * árbol de React, nunca como HTML.
 */
export function interpolate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

export type { Dictionary };
export { DEFAULT_LOCALE, isLocale };
export type { Locale };

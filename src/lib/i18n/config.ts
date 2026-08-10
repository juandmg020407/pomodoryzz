export const LOCALES = ["es", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

/** Nombre nativo de cada idioma, para el selector. */
export const LOCALE_LABELS: Record<Locale, string> = {
  es: "Español",
  en: "English",
};

/** Etiqueta BCP-47 completa, para `hreflang` y `lang`. */
export const LOCALE_TAGS: Record<Locale, string> = {
  es: "es-ES",
  en: "en-US",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

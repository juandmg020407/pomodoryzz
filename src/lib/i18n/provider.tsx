"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/es";

interface I18nValue {
  locale: Locale;
  t: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

/**
 * Reparte el diccionario entre los componentes de cliente.
 *
 * El diccionario se resuelve en el servidor y baja una sola vez con el árbol
 * serializado, así que los componentes interactivos no tienen que cargarlo ni
 * esperar a nada para pintar su texto.
 */
export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  return (
    <I18nContext.Provider value={{ locale, t: dictionary }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (value === null) {
    throw new Error("useI18n debe usarse dentro de <I18nProvider>");
  }
  return value;
}

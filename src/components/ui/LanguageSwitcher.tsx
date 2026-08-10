import Link from "next/link";

import { LOCALES, LOCALE_LABELS, type Locale } from "@/lib/i18n/config";

/**
 * Selector de idioma.
 *
 * Son enlaces reales a las rutas de cada idioma, no un cambio de estado en
 * cliente: así los rastreadores encuentran ambas versiones y el idioma queda
 * reflejado en la URL, que es lo que declara el `hreflang`.
 */
export function LanguageSwitcher({ current }: { current: Locale }) {
  return (
    <nav
      aria-label="Idioma / Language"
      className="flex items-center gap-1 rounded-[2px] border border-[var(--paper-edge)] p-1"
    >
      {LOCALES.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={`/${locale}`}
            hrefLang={locale}
            aria-current={active ? "page" : undefined}
            className={`rounded-[1px] px-3 py-1 text-xs transition-colors ${
              active
                ? "bg-[var(--paper-2)] text-[var(--text-strong)]"
                : "text-[var(--text-faint)] hover:text-[var(--text)]"
            }`}
          >
            {LOCALE_LABELS[locale]}
          </Link>
        );
      })}
    </nav>
  );
}

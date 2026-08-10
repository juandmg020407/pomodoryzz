import type { MetadataRoute } from "next";

import { LOCALES, LOCALE_TAGS } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();

  return LOCALES.map((locale) => ({
    url: `${base}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: locale === "es" ? 1 : 0.9,
    // Declarar las alternativas evita que las dos versiones compitan entre sí
    // en los buscadores por el mismo contenido en distinto idioma.
    alternates: {
      languages: Object.fromEntries(
        LOCALES.map((code) => [LOCALE_TAGS[code], `${base}/${code}`]),
      ),
    },
  }));
}

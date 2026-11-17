import { notFound } from "next/navigation";

import { TimerStage } from "@/features/timer/TimerStage";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { I18nProvider } from "@/lib/i18n/provider";
import { siteUrl } from "@/lib/seo/site";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const t = getDictionary(locale);

  /*
   * Datos estructurados. El contenido sale de los diccionarios del propio
   * proyecto, nunca de entrada externa, y se serializa con JSON.stringify
   * escapando `<` para que no pueda cerrarse la etiqueta <script>.
   */
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: t.brand.name,
        url: `${siteUrl()}/${locale}`,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Any",
        description: t.meta.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: t.landing.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <I18nProvider locale={locale} dictionary={t}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-[2px] focus:bg-[var(--color-ink-800)] focus:px-4 focus:py-2 focus:text-sm"
      >
        {t.nav.skipToTimer}
      </a>

      <TimerStage />
    </I18nProvider>
  );
}

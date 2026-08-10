import { notFound } from "next/navigation";

import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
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

      <main className="relative bg-[var(--color-ink-950)]">
        {/* Franja de separación: el borde del papel donde acaba la escena. */}
        <div
          className="h-px w-full"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--paper-edge) 20%, var(--paper-edge) 80%, transparent)",
          }}
        />

        <Features t={t} />
        <Method t={t} />
        <Science t={t} />
        <Install t={t} />
        <Faq t={t} />
      </main>

      <footer className="border-t border-[var(--paper-edge)] bg-[var(--color-ink-950)] px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 text-center">
          <div className="flex items-baseline gap-2.5">
            <span className="kanji text-base text-[var(--color-shu)]">墨</span>
            <span className="display text-sm text-[var(--text)]">
              {t.brand.name}
            </span>
          </div>

          <LanguageSwitcher current={locale} />

          <p className="text-xs text-[var(--text-faint)]">{t.footer.privacy}</p>
          <p className="text-[0.6875rem] text-[var(--text-faint)]">
            {t.footer.method}
          </p>
          <p className="text-[0.6875rem] text-[var(--text-faint)]">
            {t.footer.builtWith} · © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </I18nProvider>
  );
}

/* -------------------------------------------------------------------------- */

type T = ReturnType<typeof getDictionary>;

function SectionHeading({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body?: string;
}) {
  return (
    <header className="mb-12 max-w-2xl">
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h2 className="display text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.15] text-[var(--text-strong)]">
        {title}
      </h2>
      {body !== undefined && (
        <p className="mt-4 leading-relaxed text-[var(--text-muted)]">{body}</p>
      )}
    </header>
  );
}

function Features({ t }: { t: T }) {
  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-24">
      <SectionHeading
        eyebrow={t.landing.featuresEyebrow}
        title={t.landing.featuresTitle}
      />

      <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {t.landing.features.map((feature) => (
          <article key={feature.title} className="group relative">
            {/* El kanji es la marca de agua de la tarjeta, no un icono. */}
            <span
              className="kanji absolute -top-6 -left-2 text-6xl text-[var(--paper-2)] transition-colors duration-500 group-hover:text-[color-mix(in_oklab,var(--color-shu)_16%,transparent)]"
              aria-hidden="true"
            >
              {feature.kanji}
            </span>
            <div className="relative">
              <h3 className="display mb-2 text-lg text-[var(--text-strong)]">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                {feature.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Method({ t }: { t: T }) {
  return (
    <section
      id="method"
      className="border-t border-[var(--paper-edge)] bg-[var(--color-ink-900)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-24">
        <SectionHeading
          eyebrow={t.landing.methodEyebrow}
          title={t.landing.methodTitle}
          body={t.landing.methodBody}
        />

        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.steps.map((step, index) => (
            <li key={step.title} className="relative border-t border-[var(--paper-edge)] pt-5">
              <span className="display absolute -top-3 right-0 text-3xl text-[var(--paper-3)] tabular-nums">
                0{index + 1}
              </span>
              <h3 className="display mb-2 text-base text-[var(--text-strong)]">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Science({ t }: { t: T }) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="eyebrow mb-4">{t.landing.scienceEyebrow}</p>
      <h2 className="display text-[clamp(1.5rem,3.5vw,2.25rem)] leading-tight text-[var(--text-strong)]">
        {t.landing.scienceTitle}
      </h2>
      <p className="mx-auto mt-5 max-w-xl leading-relaxed text-[var(--text-muted)]">
        {t.landing.scienceBody}
      </p>
    </section>
  );
}

function Install({ t }: { t: T }) {
  return (
    <section
      id="install"
      className="border-t border-[var(--paper-edge)] bg-[var(--color-ink-900)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-24">
        <SectionHeading
          eyebrow={t.landing.installEyebrow}
          title={t.landing.installTitle}
          body={t.landing.installBody}
        />

        <ol className="grid gap-8 sm:grid-cols-3">
          {t.landing.installSteps.map((step, index) => (
            <li key={step.title} className="border-t border-[var(--paper-edge)] pt-5">
              <span className="display block text-2xl text-[var(--paper-3)] tabular-nums">
                0{index + 1}
              </span>
              <h3 className="display mt-2 mb-2 text-base text-[var(--text-strong)]">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        <p className="mt-10 text-sm text-[var(--text-faint)]">
          {t.landing.installFallback}
        </p>
      </div>
    </section>
  );
}

function Faq({ t }: { t: T }) {
  return (
    <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
      <SectionHeading eyebrow={t.landing.faqEyebrow} title={t.landing.faqTitle} />

      <div className="divide-y divide-[var(--paper-edge)] border-y border-[var(--paper-edge)]">
        {t.landing.faq.map((item) => (
          <details key={item.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[var(--text)] transition-colors hover:text-[var(--text-strong)]">
              <span className="display text-base">{item.q}</span>
              <span
                className="mt-1 shrink-0 text-[var(--text-faint)] transition-transform duration-300 group-open:rotate-45"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 14 14"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                >
                  <path d="M7 2v10M2 7h10" />
                </svg>
              </span>
            </summary>
            <p className="mt-3 pr-8 text-sm leading-relaxed text-[var(--text-muted)]">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

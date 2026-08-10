import type { Metadata, Viewport } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import { notFound } from "next/navigation";

import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { AppStoreProvider } from "@/lib/store/provider";
import { LOCALES, LOCALE_TAGS, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { siteUrl } from "@/lib/seo/site";

import "../globals.css";

/*
 * Este es el layout raíz de la aplicación: no existe `app/layout.tsx` porque
 * todas las rutas cuelgan de `[locale]`, y así el atributo `lang` del <html>
 * puede reflejar el idioma real de la página en vez de uno fijo.
 */

const mincho = Shippori_Mincho({
  variable: "--font-mincho",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const gothic = Zen_Kaku_Gothic_New({
  variable: "--font-gothic",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  display: "swap",
});

/**
 * Renderizado dinámico, obligatorio para que la CSP tenga sentido.
 *
 * El nonce se genera por petición en `proxy.ts`, y Next solo puede etiquetar
 * con él sus propios scripts si el HTML se produce en esa misma petición. Con
 * prerenderizado estático el HTML se fabrica una vez durante el build, donde no
 * existe ningún nonce, y el navegador acaba bloqueando todos los scripts de la
 * página.
 *
 * La alternativa habitual —mantener el prerenderizado y añadir `unsafe-inline`
 * a `script-src`— desactiva justo la protección contra XSS que la CSP aporta,
 * así que se prefiere pagar el render. El coste es mínimo: el HTML es pequeño,
 * no consulta ninguna base de datos y toda la interacción ocurre en cliente.
 */
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  const base = siteUrl();

  return {
    metadataBase: new URL(base),
    title: dictionary.meta.title,
    description: dictionary.meta.description,
    applicationName: dictionary.brand.name,
    manifest: "/manifest.webmanifest",
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        LOCALES.map((code) => [LOCALE_TAGS[code], `/${code}`]),
      ),
    },
    openGraph: {
      type: "website",
      siteName: dictionary.brand.name,
      title: dictionary.meta.title,
      description: dictionary.meta.description,
      locale: LOCALE_TAGS[isLocale(locale) ? locale : "es"],
      url: `${base}/${locale}`,
    },
    twitter: {
      card: "summary_large_image",
      title: dictionary.meta.title,
      description: dictionary.meta.description,
    },
    robots: { index: true, follow: true },
    icons: {
      icon: "/icons/icon.svg",
      apple: "/icons/apple-touch-icon.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // La app se usa a pantalla completa en móvil; el zoom sigue permitido para
  // no romper la accesibilidad de quien lo necesita.
  maximumScale: 5,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html
      lang={locale}
      className={`${mincho.variable} ${gothic.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <AppStoreProvider>{children}</AppStoreProvider>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}

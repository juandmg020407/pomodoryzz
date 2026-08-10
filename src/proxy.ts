import { NextResponse, type NextRequest } from "next/server";

import { buildCsp } from "@/lib/security/headers";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "@/lib/i18n/config";

/** Cabecera interna con la que el layout recupera el nonce de esta petición. */
export const NONCE_HEADER = "x-nonce";

/**
 * Genera un nonce criptográficamente aleatorio en base64.
 *
 * Se usa `crypto.getRandomValues` (disponible en el runtime Edge) en lugar de
 * `Math.random`, que es predecible y no sirve para nada relacionado con seguridad.
 */
function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * Elige el idioma a partir de la cabecera `Accept-Language`.
 *
 * Solo se comparan prefijos de dos letras contra la lista blanca de idiomas
 * soportados, así que ningún valor de la cabecera llega a construir una ruta.
 */
function detectLocale(request: NextRequest): string {
  const header = request.headers.get("accept-language");
  if (!header) return DEFAULT_LOCALE;

  const preferred = header
    .split(",")
    .map((part) => {
      const [tag = "", qualityPart] = part.trim().split(";q=");
      const quality = qualityPart ? Number.parseFloat(qualityPart) : 1;
      return {
        tag: tag.trim().slice(0, 2).toLowerCase(),
        quality: Number.isFinite(quality) ? quality : 0,
      };
    })
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of preferred) {
    if (isLocale(tag)) return tag;
  }
  return DEFAULT_LOCALE;
}

export function proxy(request: NextRequest): NextResponse {
  const nonce = generateNonce();
  const isDev = process.env.NODE_ENV === "development";
  const csp = buildCsp(nonce, isDev);

  const { pathname } = request.nextUrl;

  // Raíz sin idioma: redirigir al idioma preferido del navegador.
  const hasLocale = LOCALES.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (!hasLocale) {
    const locale = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    const redirect = NextResponse.redirect(url);
    applySecurityHeaders(redirect, csp);
    return redirect;
  }

  // El nonce viaja en la petición para que el layout lo lea con `headers()`,
  // y en la respuesta para que el runtime de Next etiquete sus propios scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(NONCE_HEADER, nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  applySecurityHeaders(response, csp);
  return response;
}

function applySecurityHeaders(response: NextResponse, csp: string): void {
  response.headers.set("content-security-policy", csp);
}

export const config = {
  matcher: [
    /*
     * Todas las rutas salvo los estáticos, que no ejecutan HTML y no necesitan
     * un nonce nuevo por petición (encarecería el edge sin ganancia real).
     */
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|icons|backgrounds|audio|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2|mp3|ogg)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};

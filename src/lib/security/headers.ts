/**
 * Cabeceras de seguridad de la aplicación.
 *
 * La CSP se construye por petición porque incluye un nonce irrepetible; el resto
 * de cabeceras son estáticas y se aplican desde `next.config.ts`. Mantener ambas
 * listas en este módulo evita que se desincronicen.
 */

/** Directivas que no dependen del nonce ni del entorno. */
const BASE_DIRECTIVES: Record<string, string[]> = {
  // Todo lo que no tenga una directiva propia queda restringido al mismo origen.
  "default-src": ["'self'"],
  // Los estilos de Tailwind se sirven como archivo estático, pero React inyecta
  // estilos inline en el streaming de RSC. 'unsafe-inline' aquí es aceptable:
  // sin `style-src-elem` externo no hay ejecución de código, solo presentación.
  "style-src": ["'self'", "'unsafe-inline'"],
  // blob: para los fondos que el usuario sube (nunca salen del dispositivo).
  "img-src": ["'self'", "blob:", "data:"],
  // blob: para las pistas de audio generadas o cacheadas por el service worker.
  "media-src": ["'self'", "blob:"],
  "font-src": ["'self'"],
  // Sin backend: el único destino permitido es el propio origen.
  "connect-src": ["'self'"],
  // El timer corre en un Web Worker; el service worker necesita blob: en dev.
  "worker-src": ["'self'", "blob:"],
  "manifest-src": ["'self'"],
  // Nadie puede embeber la app en un iframe (anti-clickjacking).
  "frame-ancestors": ["'none'"],
  "frame-src": ["'none'"],
  "form-action": ["'self'"],
  "base-uri": ["'self'"],
  "object-src": ["'none'"],
};

/**
 * Construye la cabecera `Content-Security-Policy` para una petición concreta.
 *
 * `strict-dynamic` hace que los scripts cargados por un script con nonce válido
 * hereden la confianza, que es justo lo que necesita el runtime de Next para
 * cargar sus chunks sin abrir la política a un allowlist de URLs.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  const scriptSrc = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];

  // El refresco rápido de Next evalúa código en desarrollo. En producción jamás.
  if (isDev) {
    scriptSrc.push("'unsafe-eval'");
  }

  const directives: Record<string, string[]> = {
    ...BASE_DIRECTIVES,
    "script-src": scriptSrc,
  };

  const serialized = Object.entries(directives)
    .map(([directive, values]) => `${directive} ${values.join(" ")}`)
    .join("; ");

  // Forzar HTTPS solo tiene sentido fuera de localhost.
  return isDev ? serialized : `${serialized}; upgrade-insecure-requests`;
}

/**
 * Cabeceras estáticas, aplicadas a todas las rutas desde `next.config.ts`.
 */
export const STATIC_SECURITY_HEADERS: ReadonlyArray<{
  key: string;
  value: string;
}> = [
  // Fuerza HTTPS durante dos años, incluidos subdominios.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Impide que el navegador adivine el tipo MIME (vector clásico de XSS).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Redundante con frame-ancestors, pero cubre navegadores antiguos.
  { key: "X-Frame-Options", value: "DENY" },
  // No filtrar la ruta completa a terceros al navegar fuera del sitio.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Denegar por defecto todas las APIs potentes que la app no usa.
  {
    key: "Permissions-Policy",
    value: [
      "accelerometer=()",
      "camera=()",
      "geolocation=()",
      "gyroscope=()",
      "magnetometer=()",
      "microphone=()",
      "payment=()",
      "usb=()",
      "interest-cohort=()",
    ].join(", "),
  },
  // Aísla el contexto de navegación: protege frente a ataques de canal lateral
  // tipo Spectre y es requisito para las APIs de alta resolución temporal.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  // Evita que el navegador ofrezca traducir o indexar de forma no deseada.
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

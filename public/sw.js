/*
 * Service worker de pomodoryzz.
 *
 * Escrito a mano en lugar de generarlo con una herramienta: la app no tiene
 * backend ni datos que sincronizar, así que toda la lógica que necesita cabe en
 * un archivo legible y sin dependencias.
 *
 * Reglas por tipo de recurso:
 *   · Navegación (HTML) → red primero. La página es lo que más cambia; si no
 *     hay conexión, se sirve la última copia guardada.
 *   · /_next/static     → caché primero. Llevan hash en el nombre y son
 *     inmutables: si está en caché, es exactamente el archivo correcto.
 *   · Resto de GET      → caché primero con revalidación en segundo plano.
 */

const VERSION = "v3";
const SHELL_CACHE = `pomodoryzz-shell-${VERSION}`;
const RUNTIME_CACHE = `pomodoryzz-runtime-${VERSION}`;

const SHELL_ASSETS = ["/es", "/en", "/icons/icon-192.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        // `reload` evita guardar una copia que el propio navegador ya tuviera
        // cacheada de una versión anterior.
        cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: "reload" }))),
      )
      // Si alguna ruta falla, la instalación no debe abortar entera.
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Solo se interceptan GET del propio origen: nada de tocar peticiones a
  // terceros ni métodos con efectos secundarios.
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, SHELL_CACHE));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;

    // Último recurso: la portada en español, que siempre se precachea.
    const fallback = await caches.match("/es");
    return (
      fallback ??
      new Response("Sin conexión", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);

  const network = fetch(request)
    .then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  return cached ?? (await network) ?? Response.error();
}

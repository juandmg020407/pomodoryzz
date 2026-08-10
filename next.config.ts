import type { NextConfig } from "next";

import { STATIC_SECURITY_HEADERS } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // No revelar el framework ni su versión en las respuestas.
  poweredByHeader: false,

  typedRoutes: true,

  // Sin esto, Turbopack remonta hasta encontrar un lockfile y puede acabar
  // tomando como raíz un directorio superior ajeno al proyecto.
  turbopack: {
    root: import.meta.dirname,
  },

  async headers() {
    return [
      {
        // La CSP se añade en el middleware porque depende del nonce; aquí van
        // las cabeceras que son idénticas en todas las peticiones.
        source: "/:path*",
        headers: [...STATIC_SECURITY_HEADERS],
      },
      {
        // El service worker no debe quedarse cacheado o los usuarios se
        // quedarían atrapados en una versión antigua de la app.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;

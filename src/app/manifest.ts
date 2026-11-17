import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "pomodoryzz — Pomodoro Timer",
    short_name: "pomodoryzz",
    description:
      "Temporizador Pomodoro con tareas anidadas, rachas y sonido ambiente. Sin cuenta y sin servidor.",
    // Arranca en español; el middleware redirige según el navegador de todos
    // modos, pero un `start_url` sin idioma provocaría un salto al abrir la app.
    start_url: "/es",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#171a17",
    theme_color: "#171a17",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

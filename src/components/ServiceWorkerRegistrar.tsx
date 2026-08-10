"use client";

import { useEffect } from "react";

/**
 * Registra el service worker que hace la app instalable y utilizable sin
 * conexión.
 *
 * Solo en producción: en desarrollo, un service worker sirviendo respuestas
 * cacheadas se pelea con el refresco rápido de Next y hace perder tiempo
 * persiguiendo cambios que sí estaban aplicados.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = (): void => {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" });
    };

    // Registrar tras la carga evita competir por ancho de banda con los
    // recursos que la primera pintura necesita.
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }, []);

  return null;
}

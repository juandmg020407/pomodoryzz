"use client";

import { useEffect, useId, useState } from "react";

import { listImages } from "@/lib/storage/images";
import { useAppSelector } from "@/lib/store/provider";

import { findScene } from "./scenes";

/**
 * Capa de fondo a pantalla completa.
 *
 * Sobre la escena van dos veladuras: un oscurecimiento regulable, para que el
 * texto conserve contraste con cualquier imagen, y un degradado que hunde los
 * bordes inferiores, donde se apoyan los controles.
 */
export function BackgroundLayer() {
  const backgroundId = useAppSelector((state) => state.appearance.backgroundId);
  const scrim = useAppSelector((state) => state.appearance.scrim);
  const uid = useId().replace(/:/g, "");

  const isCustom = backgroundId.startsWith("custom:");

  // El estado guarda a qué fondo pertenece la URL. Así no hace falta limpiarlo
  // al cambiar de escena —lo que obligaría a un `setState` dentro del efecto—:
  // basta con ignorarlo cuando no corresponde al fondo seleccionado.
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null);

  useEffect(() => {
    if (!isCustom) return;

    let objectUrl: string | null = null;
    let cancelled = false;

    void listImages().then((images) => {
      const wanted = backgroundId.slice("custom:".length);
      const found = images.find((image) => image.id === wanted);
      if (!found || cancelled) return;

      objectUrl = URL.createObjectURL(found.blob);
      setLoaded({ id: backgroundId, url: objectUrl });
    });

    return () => {
      cancelled = true;
      // Sin revocar, cada cambio de fondo dejaría el blob retenido en memoria.
      if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    };
  }, [backgroundId, isCustom]);

  const customUrl = loaded?.id === backgroundId ? loaded.url : null;
  const scene = findScene(backgroundId);

  return (
    <div
      className="washi-grain pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: isCustom ? "#0b0a09" : scene.base }}
      aria-hidden="true"
    >
      {isCustom ? (
        customUrl !== null && (
          // eslint-disable-next-line @next/next/no-img-element -- es un blob: local, no una ruta que `next/image` pueda optimizar
          <img
            src={customUrl}
            alt=""
            className="h-full w-full object-cover"
            decoding="async"
          />
        )
      ) : (
        <div className="h-full w-full">{scene.render(uid)}</div>
      )}

      {/* Veladura regulable desde ajustes. */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ backgroundColor: "#070605", opacity: scrim }}
      />

      {/* Los bordes se hunden en tinta para que la interfaz tenga dónde apoyarse,
          pero el centro queda limpio: la escena tiene que verse. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(135% 100% at 50% 35%, transparent 42%, rgb(7 6 5 / 0.42) 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-52"
        style={{
          background: "linear-gradient(to top, rgb(7 6 5 / 0.62), transparent)",
        }}
      />
    </div>
  );
}

"use client";

import { useId } from "react";

interface HankoSealProps {
  /** Glifo del sello. Uno o dos caracteres como mucho. */
  glyph?: string;
  /** Tamaño en píxeles. */
  size?: number;
  /** Un sello recién estampado se anima; los del historial ya están secos. */
  fresh?: boolean;
  /** Inclinación en grados: ningún sello se estampa perfectamente recto. */
  tilt?: number;
  /** Sello aún sin ganar: se dibuja como un hueco vacío. */
  empty?: boolean;
  title?: string;
}

/**
 * Sello hanko (印), la recompensa de cada pomodoro completado.
 *
 * Un sello real nunca sale perfecto: el borde está mellado, la tinta se
 * distribuye desigual y el ángulo depende del pulso. Esas tres imperfecciones
 * son justo lo que se reproduce aquí — un cuadrado rojo limpio no se leería
 * como un sello sino como un icono.
 */
export function HankoSeal({
  glyph = "集",
  size = 28,
  fresh = false,
  tilt = -4,
  empty = false,
  title,
}: HankoSealProps) {
  const uid = useId().replace(/:/g, "");
  const roughFilter = `seal-${uid}`;

  if (empty) {
    return (
      <span
        aria-hidden="true"
        title={title}
        className="inline-block shrink-0 rounded-[2px] border border-dashed"
        style={{
          width: size,
          height: size,
          borderColor: "rgb(239 231 216 / 0.14)",
        }}
      />
    );
  }

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center ${
        fresh ? "animate-hanko" : ""
      }`}
      style={
        {
          width: size,
          height: size,
          "--seal-tilt": `${tilt}deg`,
          transform: fresh ? undefined : `rotate(${tilt}deg)`,
        } as React.CSSProperties
      }
      title={title}
      aria-hidden="true"
    >
      {/* Halo de tinta que se expande en el momento del estampado. */}
      {fresh && (
        <span
          className="pointer-events-none absolute inset-0 rounded-[3px]"
          style={{
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--color-shu) 65%, transparent) 0%, transparent 70%)",
            animation: "ink-bloom 700ms ease-out both",
          }}
        />
      )}

      <svg viewBox="0 0 40 40" width={size} height={size}>
        <defs>
          {/* Melladuras del borde y densidad desigual de la almohadilla. */}
          <filter
            id={roughFilter}
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.14"
              numOctaves={3}
              seed={5}
              result="grain"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="grain"
              scale={2.4}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        <g filter={`url(#${roughFilter})`}>
          <rect
            x="1.5"
            y="1.5"
            width="37"
            height="37"
            rx="2.5"
            fill="none"
            stroke="var(--color-shu)"
            strokeWidth="3.4"
          />
          <text
            x="20"
            y="21"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--color-shu)"
            fontSize="22"
            className="kanji"
          >
            {glyph}
          </text>
        </g>
      </svg>
    </span>
  );
}

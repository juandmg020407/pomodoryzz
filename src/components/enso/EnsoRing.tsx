"use client";

import { useId, useMemo, type ReactNode } from "react";

import { DEFAULT_ENSO, buildEnso, type EnsoOptions } from "./geometry";

interface EnsoRingProps {
  /** Progreso de la fase, de 0 a 1. */
  progress: number;
  /** Contenido centrado dentro del anillo (los dígitos, normalmente). */
  children?: ReactNode;
  /** Suaviza el avance entre pulsos del worker. */
  animate?: boolean;
  options?: EnsoOptions;
  className?: string;
}

/**
 * Anillo de progreso dibujado como una pincelada de tinta.
 *
 * El trazo completo se pinta siempre en un tono muy apagado —el surco que el
 * pincel dejaría— y el progreso se revela con una máscara que avanza sobre él,
 * de manera que el círculo parece estar pintándose en tiempo real. Al llegar al
 * final, el ensō queda cerrado: la fase completa es el círculo completo.
 */
export function EnsoRing({
  progress,
  children,
  animate = true,
  options = DEFAULT_ENSO,
  className,
}: EnsoRingProps) {
  // Los ids han de ser únicos por instancia: la ventana flotante monta un
  // segundo anillo y los `url(#…)` de SVG son globales al documento.
  const uid = useId().replace(/:/g, "");
  const inkFilter = `ink-${uid}`;
  const glowFilter = `glow-${uid}`;
  const revealMask = `reveal-${uid}`;
  const inkGradient = `grad-${uid}`;

  const geometry = useMemo(() => buildEnso(options), [options]);
  const clamped = Math.min(1, Math.max(0, progress));
  const offset = geometry.centerLength * (1 - clamped);

  const viewBox = `0 0 ${options.cx * 2} ${options.cy * 2}`;

  return (
    <div className={`relative grid place-items-center ${className ?? ""}`}>
      <svg
        viewBox={viewBox}
        className="h-full w-full overflow-visible"
        aria-hidden="true"
        role="presentation"
      >
        <defs>
          {/*
            Desplaza los bordes del trazo con ruido fractal. Es lo que separa
            una pincelada de un arco vectorial: el contorno deja de ser liso y
            adquiere la irregularidad de las cerdas sobre la fibra del papel.
          */}
          <filter
            id={inkFilter}
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.038"
              numOctaves={3}
              seed={11}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={6.5}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          {/* Sangrado de la tinta fresca sobre la fibra del papel. */}
          <filter id={glowFilter} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation={9} />
          </filter>

          {/* La tinta no es plana: se acumula y se diluye a lo largo del trazo. */}
          <linearGradient id={inkGradient} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-bright)" />
            <stop offset="52%" stopColor="var(--accent)" />
            <stop
              offset="100%"
              stopColor="color-mix(in oklab, var(--accent) 78%, #070605)"
            />
          </linearGradient>

          {/*
            Máscara de avance: una línea gruesa recorriendo el eje del trazo,
            recortada con dasharray. Al reducirse el desfase, va destapando la
            pincelada de principio a fin.
          */}
          <mask id={revealMask} maskUnits="userSpaceOnUse">
            <path
              d={geometry.centerPath}
              fill="none"
              stroke="#fff"
              strokeWidth={options.maxWidth * 1.5}
              strokeLinecap="butt"
              strokeDasharray={geometry.centerLength}
              strokeDashoffset={offset}
              style={
                animate
                  ? {
                      transition: "stroke-dashoffset 220ms linear",
                    }
                  : undefined
              }
            />
          </mask>
        </defs>

        {/* Surco: la huella del trazo que aún no se ha recorrido. Muy tenue,
            o el anillo entero se leería como un aro gris. */}
        <path
          d={geometry.strokePath}
          fill="rgb(239 231 216 / 0.045)"
          filter={`url(#${inkFilter})`}
        />

        {/* Tinta viva, revelada por el progreso. */}
        <g mask={`url(#${revealMask})`}>
          {/* Halo: la tinta fresca cala en el papel y tiñe alrededor. */}
          <path
            d={geometry.strokePath}
            fill="var(--accent)"
            opacity="0.3"
            filter={`url(#${glowFilter})`}
          />
          <path
            d={geometry.strokePath}
            fill={`url(#${inkGradient})`}
            filter={`url(#${inkFilter})`}
          />
        </g>

        {/* Punto donde el pincel se posa: el arranque siempre está marcado. */}
        <circle
          cx={geometry.start.x}
          cy={geometry.start.y}
          r={2.6}
          fill="var(--accent-bright)"
          opacity={clamped > 0 ? 0.9 : 0.25}
        />
      </svg>

      {children !== undefined && (
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      )}
    </div>
  );
}

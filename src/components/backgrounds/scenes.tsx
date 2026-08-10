import type { ReactElement } from "react";

/**
 * Escenas de fondo dibujadas como SVG.
 *
 * Se descartó usar fotografías o ilustraciones generadas: un JPG de fondo pesa
 * megabytes, se pixela en pantallas grandes y arrastra dudas de licencia. Estas
 * escenas ocupan unos pocos kilobytes, son nítidas a cualquier resolución,
 * cargan antes de que el navegador termine de pintar y son originales.
 *
 * Todas comparten el mismo lienzo (1440×900) y se recortan con `slice`, de modo
 * que llenan cualquier proporción de pantalla sin deformarse.
 */

export interface Scene {
  id: string;
  /** Nombre mostrado en el selector. */
  label: { es: string; en: string };
  /** Tono dominante, usado como color de carga antes de pintar el SVG. */
  base: string;
  render: (uid: string) => ReactElement;
}

const VIEW_BOX = "0 0 1440 900";

/** Ruido de papel compartido por todas las escenas. */
function GrainFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="0%" y="0%" width="100%" height="100%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.9"
        numOctaves={4}
        stitchTiles="stitch"
      />
      <feColorMatrix type="saturate" values="0" />
    </filter>
  );
}

/** Difumina las capas lejanas: la perspectiva aérea del paisaje de tinta. */
function BlurFilter({ id, amount }: { id: string; amount: number }) {
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation={amount} />
    </filter>
  );
}

/* ========================================================================== */

const sumiDawn: Scene = {
  id: "sumi-dawn",
  label: { es: "Amanecer de tinta", en: "Ink dawn" },
  base: "#120d0c",
  render: (uid) => (
    <svg
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d0a09" />
          <stop offset="34%" stopColor="#2b1512" />
          <stop offset="62%" stopColor="#6b2f1c" />
          <stop offset="82%" stopColor="#a85229" />
          <stop offset="100%" stopColor="#c9762f" />
        </linearGradient>
        <radialGradient id={`${uid}-sun`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffb066" stopOpacity="1" />
          <stop offset="22%" stopColor="#f5793f" stopOpacity="0.8" />
          <stop offset="55%" stopColor="#d9442f" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#d9442f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8d9c4" stopOpacity="0" />
          <stop offset="55%" stopColor="#e8d9c4" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#e8d9c4" stopOpacity="0" />
        </linearGradient>
        <BlurFilter id={`${uid}-far`} amount={7} />
        <BlurFilter id={`${uid}-mid`} amount={2.5} />
        <GrainFilter id={`${uid}-grain`} />
      </defs>

      <rect width="1440" height="900" fill={`url(#${uid}-sky)`} />

      {/* Sol naciente: el único elemento cálido y saturado de la escena. */}
      <circle cx="1020" cy="486" r="330" fill={`url(#${uid}-sun)`} />
      <circle cx="1020" cy="486" r="86" fill="#ffc27d" opacity="0.96" />

      {/* Jirones de nube cruzando el disco. En el paisaje japonés estas franjas
          horizontales dan la escala y evitan el sol de calendario. Se dibujan
          como elipses muy aplastadas y difuminadas: un rectángulo, por mucho
          que se redondee, se lee como un elemento de interfaz, no como nube. */}
      <g filter={`url(#${uid}-mid)`} fill="#1a0e0b">
        <ellipse cx="1046" cy="434" rx="286" ry="6" opacity="0.5" />
        <ellipse cx="1062" cy="470" rx="196" ry="4.5" opacity="0.4" />
        <ellipse cx="1006" cy="524" rx="342" ry="8" opacity="0.55" />
        <ellipse cx="1120" cy="556" rx="168" ry="4" opacity="0.35" />
      </g>

      {/* Cordillera lejana, casi disuelta en la bruma. */}
      <g filter={`url(#${uid}-far)`} opacity="0.62">
        <path
          d="M0 600 C 140 520 250 556 360 512 C 470 468 540 520 660 498 C 780 476 850 430 980 468 C 1110 506 1200 470 1310 500 L1440 476 L1440 900 L0 900 Z"
          fill="#3a1d16"
        />
      </g>

      {/* Cordillera media. */}
      <g filter={`url(#${uid}-mid)`} opacity="0.92">
        <path
          d="M0 686 C 120 640 210 664 300 618 C 390 572 470 610 560 588 C 650 566 720 596 820 570 C 920 544 1000 588 1110 566 C 1220 544 1320 580 1440 552 L1440 900 L0 900 Z"
          fill="#1a0f0c"
        />
      </g>

      {/* Bandas de niebla entre cordilleras: lo que da la profundidad. */}
      <rect x="0" y="560" width="1440" height="120" fill={`url(#${uid}-mist)`} />
      <rect x="0" y="670" width="1440" height="90" fill={`url(#${uid}-mist)`} opacity="0.7" />

      {/* Primer plano: silueta plena de tinta, sin difuminar. */}
      <path
        d="M0 790 C 160 742 260 776 380 740 C 500 704 590 748 700 726 C 810 704 900 742 1030 716 C 1160 690 1300 728 1440 700 L1440 900 L0 900 Z"
        fill="#080605"
      />

      {/* Pino a contraluz: el detalle que fija la escala. */}
      <g fill="#050403" opacity="0.95">
        <path d="M212 790 L219 690 L226 790 Z" />
        <path d="M180 714 C 206 700 232 700 258 714 C 232 706 206 706 180 714 Z" />
        <path d="M172 742 C 204 726 234 726 266 742 C 234 732 204 732 172 742 Z" />
        <path d="M164 770 C 200 752 238 752 274 770 C 238 758 200 758 164 770 Z" />
      </g>

      {/* Bandada: cuatro trazos de pincel. */}
      <g stroke="#0d0908" strokeWidth="2.4" fill="none" opacity="0.55" strokeLinecap="round">
        <path d="M560 300 q 12 -9 24 0" />
        <path d="M600 278 q 10 -8 20 0" />
        <path d="M636 308 q 9 -7 18 0" />
        <path d="M666 286 q 7 -6 14 0" />
      </g>

      <rect width="1440" height="900" filter={`url(#${uid}-grain)`} opacity="0.16" />
    </svg>
  ),
};

/* ========================================================================== */

const nordShore: Scene = {
  id: "nord-shore",
  label: { es: "Costa del norte", en: "Northern shore" },
  base: "#0a0f14",
  render: (uid) => (
    <svg
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070b0f" />
          <stop offset="45%" stopColor="#111c26" />
          <stop offset="78%" stopColor="#2b3d4c" />
          <stop offset="100%" stopColor="#4d6273" />
        </linearGradient>
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#31485a" />
          <stop offset="100%" stopColor="#0a1119" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#d9c9a8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#d9c9a8" stopOpacity="0" />
        </radialGradient>
        <BlurFilter id={`${uid}-far`} amount={6} />
        <GrainFilter id={`${uid}-grain`} />
      </defs>

      <rect width="1440" height="900" fill={`url(#${uid}-sky)`} />
      <circle cx="470" cy="520" r="240" fill={`url(#${uid}-glow)`} />

      {/* Acantilados al fondo, atenuados por la distancia. */}
      <g filter={`url(#${uid}-far)`} opacity="0.55">
        <path d="M0 560 L 90 470 L 168 528 L 250 452 L 330 540 L 400 500 L 460 556 L0 560 Z" fill="#1b2a36" />
        <path d="M1180 548 L 1250 462 L 1330 522 L 1392 466 L 1440 536 L 1440 560 L 1180 560 Z" fill="#1b2a36" />
      </g>

      <rect x="0" y="556" width="1440" height="344" fill={`url(#${uid}-sea)`} />

      {/* Olas: crestas superpuestas, más juntas hacia el horizonte. Cada
          cresta lleva su rizo, el gesto característico de la ola de Hokusai. */}
      <g fill="none" strokeLinecap="round">
        <g stroke="#7d97ab" strokeWidth="1.6" opacity="0.35">
          <path d="M0 596 q 60 -10 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0" />
          <path d="M-40 620 q 70 -12 140 0 t 140 0 t 140 0 t 140 0 t 140 0 t 140 0 t 140 0 t 140 0 t 140 0 t 140 0" />
        </g>
        <g stroke="#93aec2" strokeWidth="2.4" opacity="0.45">
          <path d="M-30 664 q 90 -18 180 0 t 180 0 t 180 0 t 180 0 t 180 0 t 180 0 t 180 0 t 180 0" />
          <path d="M-60 716 q 110 -22 220 0 t 220 0 t 220 0 t 220 0 t 220 0 t 220 0 t 220 0" />
        </g>
        <g stroke="#b7cede" strokeWidth="3.4" opacity="0.55">
          <path d="M-80 782 q 140 -30 280 0 t 280 0 t 280 0 t 280 0 t 280 0 t 280 0" />
          <path d="M-120 856 q 170 -36 340 0 t 340 0 t 340 0 t 340 0 t 340 0" />
        </g>
        {/* Rizos de espuma en las crestas del primer plano. */}
        <g stroke="#dbe8f1" strokeWidth="2.2" opacity="0.5">
          <path d="M180 772 q 22 -16 40 -2 q -18 -6 -30 6" />
          <path d="M740 776 q 26 -18 46 -2 q -20 -7 -34 7" />
          <path d="M1120 768 q 20 -15 36 -2 q -16 -6 -26 6" />
          <path d="M420 846 q 28 -20 50 -3 q -22 -8 -36 8" />
          <path d="M980 850 q 24 -18 44 -3 q -19 -7 -32 7" />
        </g>
      </g>

      {/* Barco lejano: una vela y un casco, nada más. */}
      <g opacity="0.62" fill="#0c141b">
        <path d="M690 548 L 690 500 L 726 540 Z" />
        <path d="M666 552 q 30 12 60 0 q -30 8 -60 0 Z" />
      </g>

      <rect width="1440" height="900" filter={`url(#${uid}-grain)`} opacity="0.14" />
    </svg>
  ),
};

/* ========================================================================== */

const bambooNight: Scene = {
  id: "bamboo-night",
  label: { es: "Bambú de noche", en: "Bamboo at night" },
  base: "#0a0d0a",
  render: (uid) => (
    <svg
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#060806" />
          <stop offset="55%" stopColor="#0d130e" />
          <stop offset="100%" stopColor="#161d16" />
        </linearGradient>
        <radialGradient id={`${uid}-moon`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e9e3d2" stopOpacity="0.9" />
          <stop offset="18%" stopColor="#e9e3d2" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#e9e3d2" stopOpacity="0" />
        </radialGradient>
        <BlurFilter id={`${uid}-far`} amount={5} />
        <GrainFilter id={`${uid}-grain`} />
      </defs>

      <rect width="1440" height="900" fill={`url(#${uid}-sky)`} />

      <circle cx="1080" cy="260" r="230" fill={`url(#${uid}-moon)`} />
      <circle cx="1080" cy="260" r="88" fill="#efe9d8" opacity="0.92" />

      {/* Cañas lejanas, desenfocadas. */}
      <g filter={`url(#${uid}-far)`} opacity="0.35" fill="#1e2a1f">
        {[120, 300, 520, 760, 980, 1240, 1380].map((x, index) => (
          <rect key={x} x={x} y={-40} width={index % 2 === 0 ? 16 : 11} height={1000} rx="5" />
        ))}
      </g>

      {/* Cañas del primer plano, con nudos y ramas. */}
      <g fill="#0a100b">
        {[
          { x: 60, w: 30 },
          { x: 236, w: 22 },
          { x: 400, w: 34 },
          { x: 1160, w: 26 },
          { x: 1300, w: 36 },
        ].map(({ x, w }) => (
          <g key={x}>
            <rect x={x} y={-60} width={w} height={1020} rx={w / 2.6} />
            {[120, 300, 480, 660, 840].map((y) => (
              <rect
                key={y}
                x={x - 3}
                y={y}
                width={w + 6}
                height={5}
                rx="2"
                fill="#050805"
              />
            ))}
          </g>
        ))}
      </g>

      {/* Hojas: lanzas finas que rompen la verticalidad. */}
      <g fill="#0c130c" opacity="0.9">
        <path d="M90 300 q 90 -46 170 -18 q -84 6 -170 18 Z" />
        <path d="M90 340 q 74 34 148 78 q -78 -26 -148 -78 Z" />
        <path d="M434 470 q 96 -40 176 -8 q -88 0 -176 8 Z" />
        <path d="M1186 240 q -96 -34 -176 6 q 88 -6 176 -6 Z" />
        <path d="M1336 620 q -104 30 -180 90 q 92 -40 180 -90 Z" />
      </g>

      <rect width="1440" height="900" filter={`url(#${uid}-grain)`} opacity="0.15" />
    </svg>
  ),
};

/* ========================================================================== */

const laternRain: Scene = {
  id: "lantern-rain",
  label: { es: "Callejón con lluvia", en: "Alley in the rain" },
  base: "#0b0a0d",
  render: (uid) => (
    <svg
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#07060a" />
          <stop offset="60%" stopColor="#120f16" />
          <stop offset="100%" stopColor="#1d1720" />
        </linearGradient>
        <radialGradient id={`${uid}-lantern`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8823f" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#e8823f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-wet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8823f" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#e8823f" stopOpacity="0" />
        </linearGradient>
        <BlurFilter id={`${uid}-far`} amount={6} />
        <GrainFilter id={`${uid}-grain`} />
      </defs>

      <rect width="1440" height="900" fill={`url(#${uid}-sky)`} />

      {/* Fachadas al fondo. */}
      <g filter={`url(#${uid}-far)`} opacity="0.6" fill="#191420">
        <rect x="60" y="300" width="200" height="600" />
        <rect x="300" y="220" width="150" height="680" />
        <rect x="1020" y="260" width="180" height="640" />
        <rect x="1240" y="330" width="160" height="570" />
      </g>

      {/* Aleros del callejón, en tinta plena. */}
      <g fill="#0a0810">
        <path d="M0 240 L 340 300 L 340 900 L 0 900 Z" />
        <path d="M1440 260 L 1080 320 L 1080 900 L 1440 900 Z" />
        <path d="M0 232 L 350 292 L 350 330 L 0 274 Z" fill="#060409" />
        <path d="M1440 252 L 1070 312 L 1070 350 L 1440 292 Z" fill="#060409" />
      </g>

      {/* Farolillos: la única fuente de luz. */}
      {[
        { x: 300, y: 380, r: 130 },
        { x: 1128, y: 448, r: 110 },
        { x: 392, y: 540, r: 84 },
      ].map(({ x, y, r }) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill={`url(#${uid}-lantern)`} />
          <ellipse cx={x} cy={y} rx="17" ry="24" fill="#f0a05c" opacity="0.92" />
          <rect x={x - 18} y={y - 27} width="36" height="3" fill="#2a1a12" />
          <rect x={x - 18} y={y + 24} width="36" height="3" fill="#2a1a12" />
        </g>
      ))}

      {/* Suelo mojado devolviendo el reflejo. */}
      <rect x="0" y="760" width="1440" height="140" fill={`url(#${uid}-wet)`} />
      <g opacity="0.28" fill="#f0a05c">
        <ellipse cx="300" cy="820" rx="70" ry="7" />
        <ellipse cx="1128" cy="838" rx="58" ry="6" />
      </g>

      {/* Lluvia: trazos diagonales de distinta longitud y opacidad. */}
      <g stroke="#cfd6e4" strokeLinecap="round">
        {Array.from({ length: 90 }, (_, index) => {
          // Distribución determinista: mismo dibujo en servidor y cliente.
          const x = (index * 137) % 1460;
          const y = (index * 233) % 880;
          const length = 26 + ((index * 7) % 34);
          const opacity = 0.08 + ((index * 13) % 17) / 100;
          return (
            <line
              key={index}
              x1={x}
              y1={y}
              x2={x - length * 0.32}
              y2={y + length}
              strokeWidth={index % 5 === 0 ? 1.5 : 0.9}
              opacity={opacity}
            />
          );
        })}
      </g>

      <rect width="1440" height="900" filter={`url(#${uid}-grain)`} opacity="0.15" />
    </svg>
  ),
};

/* ========================================================================== */

export const SCENES: Scene[] = [sumiDawn, nordShore, bambooNight, laternRain];

export function findScene(id: string): Scene {
  return SCENES.find((scene) => scene.id === id) ?? SCENES[0]!;
}

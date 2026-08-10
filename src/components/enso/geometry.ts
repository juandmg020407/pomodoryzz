/**
 * Geometría del ensō (円相), el círculo que la caligrafía zen pinta de un solo
 * trazo.
 *
 * Un anillo de progreso normal es un `<circle>` con `stroke-width` constante:
 * una tubería. Un trazo de pincel no tiene grosor constante — nace fino cuando
 * las cerdas tocan el papel, engorda con la presión y se afila al levantarse.
 * Por eso aquí el trazo no se dibuja con `stroke` sino como un polígono
 * RELLENO: se recorre el borde exterior con un radio de `r + w(t)/2` y se
 * vuelve por el interior con `r - w(t)/2`, de modo que `w(t)` puede variar
 * libremente a lo largo del recorrido.
 *
 * Todo es determinista: las mismas entradas dan el mismo path en el servidor y
 * en el cliente, lo que evita desajustes de hidratación.
 */

export interface EnsoOptions {
  cx: number;
  cy: number;
  radius: number;
  /** Grosor máximo del trazo, en unidades del viewBox. */
  maxWidth: number;
  /** Ángulo inicial en grados (0 = este, crece en sentido horario). */
  startAngle: number;
  /** Barrido total en grados. Por debajo de 360 queda la apertura del ensō. */
  sweep: number;
  segments: number;
}

export const DEFAULT_ENSO: EnsoOptions = {
  cx: 200,
  cy: 200,
  radius: 148,
  maxWidth: 27,
  // Arranca poco antes de las 12 en punto y deja la apertura arriba a la
  // izquierda, que es donde el pincel levanta en la ejecución tradicional.
  startAngle: -96,
  sweep: 347,
  segments: 220,
};

export interface EnsoGeometry {
  /** Contorno relleno del trazo completo. */
  strokePath: string;
  /** Línea central, usada como máscara para revelar el progreso. */
  centerPath: string;
  /** Longitud real de la línea central, para `stroke-dasharray`. */
  centerLength: number;
  /** Punto donde el pincel se posa, para marcar el arranque. */
  start: { x: number; y: number };
}

function polar(cx: number, cy: number, r: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;
  return [cx + r * Math.cos(radians), cy + r * Math.sin(radians)];
}

/**
 * Perfil de presión del pincel a lo largo del trazo, de 0 a 1.
 *
 * - Ataque: las cerdas se asientan en el primer 7% del recorrido.
 * - Cuerpo: la presión ondula levemente, como una mano real.
 * - Remate: el último cuarto se afila hasta casi desaparecer.
 */
function pressure(t: number): number {
  const attack = Math.min(1, t / 0.05) ** 0.5;
  const release = t > 0.78 ? Math.max(0, (1 - (t - 0.78) / 0.22) ** 1.35) : 1;
  // La modulación del cuerpo es amplia a propósito: con variaciones pequeñas el
  // trazo vuelve a leerse como un arco de grosor constante.
  const body = 0.72 + 0.28 * Math.sin(t * Math.PI * 1.8 + 0.3);
  return Math.max(0.05, attack * release * body);
}

/**
 * Desviación del radio: un círculo pintado a mano nunca es un círculo perfecto.
 * Dos senos de periodo distinto bastan para que se lea como orgánico sin que
 * parezca un error.
 */
function wobble(t: number): number {
  return Math.sin(t * 6.4 + 0.9) * 1.9 + Math.sin(t * 13.1 + 2.4) * 0.85;
}

const round = (value: number): string => value.toFixed(2);

export function buildEnso(options: EnsoOptions = DEFAULT_ENSO): EnsoGeometry {
  const { cx, cy, radius, maxWidth, startAngle, sweep, segments } = options;

  const outer: Array<[number, number]> = [];
  const inner: Array<[number, number]> = [];
  const center: Array<[number, number]> = [];

  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const angle = startAngle + sweep * t;
    const r = radius + wobble(t);
    const halfWidth = (maxWidth * pressure(t)) / 2;

    outer.push(polar(cx, cy, r + halfWidth, angle));
    inner.push(polar(cx, cy, r - halfWidth, angle));
    center.push(polar(cx, cy, r, angle));
  }

  // Ida por el borde exterior, vuelta por el interior: el resultado es una
  // silueta cerrada cuyo grosor sigue el perfil de presión.
  const forward = outer
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${round(x)} ${round(y)}`)
    .join("");
  const backward = inner
    .slice()
    .reverse()
    .map(([x, y]) => `L${round(x)} ${round(y)}`)
    .join("");

  const centerPath = center
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${round(x)} ${round(y)}`)
    .join("");

  let centerLength = 0;
  for (let index = 1; index < center.length; index += 1) {
    const previous = center[index - 1];
    const current = center[index];
    if (!previous || !current) continue;
    centerLength += Math.hypot(current[0] - previous[0], current[1] - previous[1]);
  }

  const [startX, startY] = center[0] ?? [cx, cy];

  return {
    strokePath: `${forward}${backward}Z`,
    centerPath,
    centerLength,
    start: { x: startX, y: startY },
  };
}

/**
 * Saneado de texto introducido por la persona usuaria.
 *
 * React ya escapa el contenido al renderizar, así que esto no es la única
 * defensa contra XSS sino una capa previa: normaliza lo que se GUARDA, de modo
 * que el dato en disco esté limpio aunque más adelante se exporte, se copie a un
 * `title`, se mande a una notificación del sistema o acabe en un backend.
 */

/**
 * Rangos de caracteres invisibles que se eliminan de todo texto guardado.
 *
 * Se declaran como números y el patrón se construye en tiempo de ejecución, en
 * lugar de incrustar los caracteres en el literal del regex. Un carácter de
 * control escrito directamente en el fuente es invisible en un diff y en la
 * revisión de un PR, que es justo el mecanismo que estos ataques explotan.
 */
const INVISIBLE_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x00, 0x08], // C0 de control (se conservan tab, LF y CR: los normaliza \s+)
  [0x0b, 0x0c],
  [0x0e, 0x1f],
  [0x7f, 0x9f], // DEL y controles C1
  [0x200b, 0x200f], // espacios de ancho cero y marcas de dirección
  [0x202a, 0x202e], // anulaciones bidi: la base del ataque "Trojan Source"
  [0x2060, 0x2064], // uniones invisibles
  [0x2066, 0x2069], // aislamientos bidi
  [0xfeff, 0xfeff], // BOM incrustado
];

function toEscape(code: number): string {
  return `\\u${code.toString(16).padStart(4, "0")}`;
}

const INVISIBLE_CHARS = new RegExp(
  `[${INVISIBLE_RANGES.map(([from, to]) =>
    from === to ? toEscape(from) : `${toEscape(from)}-${toEscape(to)}`,
  ).join("")}]`,
  "gu",
);

/**
 * Normaliza y acorta un texto de una sola línea.
 *
 * @param input Valor crudo, de cualquier tipo: se ignora si no es una cadena.
 * @param maxLength Tope de caracteres tras la normalización.
 */
export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";

  return (
    input
      // NFC evita que dos textos visualmente idénticos se guarden distinto.
      .normalize("NFC")
      .replace(INVISIBLE_CHARS, "")
      // Cualquier salto de línea o tabulador pasa a ser un espacio simple.
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength)
  );
}

/**
 * Comprueba que una cadena sirve como identificador interno.
 *
 * Los ids provienen de `crypto.randomUUID`, pero al leerlos de disco hay que
 * confirmar que nadie los ha editado a mano para meter algo raro.
 */
export function isSafeId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    /^[A-Za-z0-9_-]+$/.test(value)
  );
}

/**
 * Restringe un número a un rango, descartando `NaN` e infinitos.
 *
 * Se usa al releer los ajustes: un valor manipulado en localStorage no debe
 * poder producir una duración negativa ni un bucle infinito.
 */
export function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

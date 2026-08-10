/**
 * Cuenta atrás como `MM:SS`, o `H:MM:SS` a partir de una hora.
 *
 * Se redondea hacia arriba: mientras quede una fracción de segundo el reloj
 * sigue mostrando ese segundo, de modo que el `00:00` coincide con el final
 * real y no aparece un segundo antes.
 */
export function formatCountdown(ms: number, withSeconds = true): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (!withSeconds) {
    const displayMinutes = Math.max(0, Math.ceil(ms / 60000));
    return hours > 0
      ? `${hours}:${String(displayMinutes % 60).padStart(2, "0")}`
      : String(displayMinutes);
  }

  const pad = (value: number): string => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

/** Tiempo acumulado en lenguaje corto: `45 min`, `2 h 05`. */
export function formatTracked(
  ms: number,
  labels: { hours: string; minutes: string },
): string {
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 60) return `${totalMinutes} ${labels.minutes}`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} ${labels.hours} ${String(minutes).padStart(2, "0")}`;
}

/** Hora del reloj local, en el formato que corresponda al idioma. */
export function formatClock(timestamp: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

/** Etiqueta corta de día para las gráficas: `lun`, `mar`… */
export function formatWeekday(dateKey: string, locale: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return "";

  return new Intl.DateTimeFormat(locale, { weekday: "short" })
    .format(new Date(year, month - 1, day))
    .replace(".", "");
}

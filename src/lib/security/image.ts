/**
 * Validación y normalización de las imágenes que sube la persona usuaria.
 *
 * Las imágenes nunca salen del dispositivo, pero eso no las hace inofensivas:
 * un archivo se convierte en un `blob:` que el propio documento carga, así que
 * conviene tratarlo como entrada no confiable.
 */

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_CUSTOM_IMAGES = 8;
/** Suficiente para pantallas 5K sin guardar archivos de decenas de megas. */
const MAX_DIMENSION = 2560;
const OUTPUT_QUALITY = 0.82;

export type ImageValidationError =
  | "invalid-type"
  | "too-large"
  | "processing-error";

/**
 * Firmas de archivo aceptadas.
 *
 * Se comprueban los bytes reales en lugar de fiarse de `File.type`, que
 * proviene del sistema operativo y se deduce de la extensión: renombrar
 * `algo.exe` a `algo.png` basta para falsearlo.
 */
const SIGNATURES: ReadonlyArray<{
  mime: string;
  offset: number;
  bytes: number[];
}> = [
  { mime: "image/jpeg", offset: 0, bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/png", offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  // WebP: "RIFF" seguido del tamaño y, en el byte 8, "WEBP".
  { mime: "image/webp", offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
];

function matches(view: Uint8Array, offset: number, bytes: number[]): boolean {
  return bytes.every((byte, index) => view[offset + index] === byte);
}

/** Detecta el tipo real a partir de la cabecera del archivo. */
export async function detectImageType(file: Blob): Promise<string | null> {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());

  for (const signature of SIGNATURES) {
    if (!matches(header, signature.offset, signature.bytes)) continue;

    if (signature.mime === "image/webp") {
      // "WEBP" en el offset 8 confirma que el contenedor RIFF es una imagen.
      const isWebp = matches(header, 8, [0x57, 0x45, 0x42, 0x50]);
      if (!isWebp) continue;
    }
    return signature.mime;
  }
  return null;
}

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Valida, reescala y vuelve a codificar una imagen.
 *
 * El paso por `<canvas>` no es solo para ahorrar espacio: al redibujar los
 * píxeles y exportarlos de nuevo, todo lo que no sea imagen —metadatos EXIF,
 * perfiles de color manipulados, datos anexados al final del archivo, archivos
 * políglota que son PNG y HTML a la vez— se queda fuera. Lo que se guarda es un
 * mapa de píxeles nuevo, no el archivo original.
 */
export async function processImage(
  file: File,
): Promise<{ ok: true; image: ProcessedImage } | { ok: false; error: ImageValidationError }> {
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "too-large" };
  }

  const detected = await detectImageType(file);
  if (detected === null) {
    return { ok: false, error: "invalid-type" };
  }

  let bitmap: ImageBitmap;
  try {
    // `createImageBitmap` decodifica fuera del hilo principal y, a diferencia
    // de un <img>, no ejecuta nada que el archivo pudiera llevar dentro.
    bitmap = await createImageBitmap(file);
  } catch {
    return { ok: false, error: "processing-error" };
  }

  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (context === null) {
      return { ok: false, error: "processing-error" };
    }

    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", OUTPUT_QUALITY);
    });

    if (blob === null) {
      return { ok: false, error: "processing-error" };
    }

    return { ok: true, image: { blob, width, height } };
  } catch {
    return { ok: false, error: "processing-error" };
  } finally {
    bitmap.close();
  }
}

/**
 * Genera los PNG del manifiesto a partir del SVG del icono.
 *
 * Se ejecuta a mano (`npm run icons`) y el resultado se versiona: no hace falta
 * que `sharp` participe en el build de producción ni en el de Vercel.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(here, "..", "public", "icons");

const source = await readFile(resolve(iconsDir, "icon.svg"));

/**
 * Variante enmascarable: Android recorta el icono en formas distintas según el
 * lanzador, y solo garantiza que se vea el 80% central. El ensō se reduce para
 * que ningún recorte se lo coma.
 */
const maskable = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
     <rect width="512" height="512" fill="#0b0a09"/>
     <g transform="translate(256 256) scale(0.66) translate(-256 -256)">
       ${source
         .toString("utf8")
         .replace(/<\?xml.*?\?>/, "")
         .replace(/<svg[^>]*>/, "")
         .replace("</svg>", "")}
     </g>
   </svg>`,
);

const targets = [
  { name: "icon-192.png", size: 192, input: source },
  { name: "icon-512.png", size: 512, input: source },
  { name: "apple-touch-icon.png", size: 180, input: source },
  { name: "icon-maskable-512.png", size: 512, input: maskable },
];

await mkdir(iconsDir, { recursive: true });

for (const { name, size, input } of targets) {
  const output = await sharp(input, { density: 400 })
    .resize(size, size, { fit: "contain" })
    .png({ compressionLevel: 9 })
    .toBuffer();

  await writeFile(resolve(iconsDir, name), output);
  console.log(
    `  ✓ ${name} (${size}×${size}, ${(output.length / 1024).toFixed(1)} kB)`,
  );
}

// El favicon clásico que Next sirve desde src/app.
const favicon = await sharp(source, { density: 400 })
  .resize(32, 32)
  .png({ compressionLevel: 9 })
  .toBuffer();
await writeFile(
  resolve(here, "..", "public", "icons", "favicon-32.png"),
  favicon,
);
console.log("  ✓ favicon-32.png");

// ICO con PNG incrustado: el favicon clásico también sigue la marca actual.
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header[6] = 32;
header[7] = 32;
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(favicon.length, 14);
header.writeUInt32LE(22, 18);
await writeFile(
  resolve(here, "..", "src", "app", "favicon.ico"),
  Buffer.concat([header, favicon]),
);

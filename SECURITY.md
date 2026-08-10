# Seguridad

## Modelo de amenazas

pomodoryzz no tiene backend, ni cuentas, ni base de datos. Eso elimina de
entrada clases enteras de vulnerabilidades —inyección SQL, escalada de
privilegios, fuga de datos entre usuarios, robo de sesión—, pero no lo convierte
en algo intrínsecamente seguro. Lo que queda es una superficie de ataque
concreta, y es la que se defiende aquí:

| Amenaza | Por qué aplica | Mitigación |
| --- | --- | --- |
| XSS almacenado | Los títulos de tarea son texto libre que se guarda y se vuelve a pintar en cada carga | React escapa al renderizar, y además todo texto se normaliza antes de guardarse (`src/lib/security/sanitize.ts`) |
| XSS por dependencia | Un paquete comprometido podría inyectar un script | CSP con nonce por petición y `strict-dynamic`: sin nonce válido, ningún script se ejecuta |
| Estado envenenado | `localStorage` es editable desde la consola o por una extensión | Todo lo leído de disco pasa por un esquema Zod (`src/core/schemas.ts`); lo que no valida se descarta |
| Archivo malicioso disfrazado de imagen | La subida de fondos acepta archivos del usuario | Verificación de firma real del archivo y recodificación completa en canvas (`src/lib/security/image.ts`) |
| Clickjacking | Un tercero podría embeber la app en un iframe | `frame-ancestors 'none'` y `X-Frame-Options: DENY` |
| Fuga de datos a terceros | No debería salir nada del dispositivo | `connect-src 'self'`: el navegador bloquea cualquier petición a otro origen |
| Cadena de suministro | Cada dependencia es código ajeno ejecutándose | Solo una dependencia de producción (`zod`); auditoría y CodeQL en CI; Dependabot semanal |

## Content Security Policy

La CSP se construye por petición en `src/proxy.ts`, con un nonce de 128 bits
generado con `crypto.getRandomValues`.

```
default-src 'self';
script-src  'self' 'nonce-{aleatorio}' 'strict-dynamic';
style-src   'self' 'unsafe-inline';
img-src     'self' blob: data:;
connect-src 'self';
frame-ancestors 'none';
object-src  'none';
base-uri    'self';
```

Dos decisiones merecen explicación:

**Por qué las páginas se renderizan de forma dinámica.** Un nonce solo protege
si es distinto en cada respuesta. Con prerenderizado estático, el HTML se
fabrica una vez durante el build —donde no existe ningún nonce— y el navegador
acabaría bloqueando todos los scripts de la aplicación. La alternativa habitual
es añadir `'unsafe-inline'` a `script-src`, pero eso desactiva justo la
protección contra XSS que la CSP aporta. Se prefiere pagar el coste del render:
el HTML es pequeño y no consulta ninguna base de datos.

**Por qué `style-src` sí permite `'unsafe-inline'`.** React inyecta estilos
inline durante el streaming de componentes de servidor. A diferencia de un
script, un estilo inline no ejecuta código; el riesgo residual es de
exfiltración por selectores CSS, que aquí no aplica porque no hay ningún dato
sensible en el DOM.

## Otras cabeceras

Definidas en `src/lib/security/headers.ts` y aplicadas desde `next.config.ts`:
HSTS con `preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` denegando cámara,
micrófono, geolocalización, pagos y sensores, y `Cross-Origin-Opener-Policy` /
`Cross-Origin-Resource-Policy` en `same-origin`. `X-Powered-By` se desactiva
para no anunciar el framework ni su versión.

## Validación de imágenes

Las imágenes de fondo que sube la persona usuaria nunca salen del dispositivo,
pero se tratan como entrada no confiable:

1. **Límite de tamaño** antes de leer nada (8 MB).
2. **Firma real del archivo**: se leen los primeros bytes y se comparan con las
   cabeceras conocidas de JPEG, PNG y WebP. El `File.type` que reporta el
   navegador se deduce de la extensión y falsearlo es trivial.
3. **Decodificación aislada** con `createImageBitmap`, que no ejecuta nada de lo
   que el archivo pudiera contener.
4. **Recodificación completa** en `<canvas>`. Lo que se guarda es un WebP nuevo
   generado a partir de los píxeles, así que metadatos EXIF, datos anexados al
   final del archivo y archivos políglota se quedan fuera.

## Caracteres invisibles

`sanitizeText` elimina controles bidireccionales (U+202A–U+202E, U+2066–U+2069)
y espacios de ancho cero de todo texto guardado. Son la base del ataque *Trojan
Source*, que reordena visualmente un texto para que aparente decir algo distinto
de lo que contiene. Los rangos se declaran como números y el patrón se construye
en tiempo de ejecución: un carácter de control escrito literalmente en el
código fuente sería invisible al revisar un cambio, que es exactamente lo que el
ataque explota.

## Privacidad

No hay analítica, ni cookies, ni peticiones a terceros, ni fuentes cargadas
desde un CDN externo (se sirven desde el propio origen). No existe banner de
consentimiento porque no hay nada que consentir. Los datos se pueden exportar o
borrar por completo desde Ajustes → Datos.

## Reportar una vulnerabilidad

Abre un aviso privado en la pestaña **Security** del repositorio
(*Report a vulnerability*). Por favor no la publiques en un issue abierto hasta
que exista una corrección.

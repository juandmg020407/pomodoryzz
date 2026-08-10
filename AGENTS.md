# Notas para trabajar en este repositorio

## Arquitectura

El código está dividido en capas, y la dirección de las dependencias importa:

```
src/core/       Dominio puro. Sin React, sin DOM, sin acceso a red.
                Funciones que reciben estado y devuelven estado nuevo.
                No importa nada de lib/ ni de components/.

src/lib/        Infraestructura: persistencia, seguridad, audio, i18n.
                Puede importar de core/. Nunca de features/.

src/features/   Funcionalidades completas (timer, tasks, settings…).
                Componen core/ + lib/ + components/.

src/components/ Piezas visuales reutilizables sin lógica de negocio.

src/workers/    Código que corre fuera del hilo principal.
```

Si una función necesita `window` o `document`, no pertenece a `core/`.

## Reglas que no son negociables

**Todo lo que se lee del almacenamiento se valida.** `localStorage` es editable
por cualquiera. Nada entra en el estado sin pasar por un esquema de
`src/core/schemas.ts`. Si añades un campo persistido, añade su esquema.

**Las clases CSS propias van dentro de `@layer`.** Una regla fuera de toda capa
gana a las utilidades de Tailwind. `.shoji { position: relative }` sin capa
anularía un `fixed` puesto en el marcado, y el fallo se manifiesta lejos de su
causa.

**Las páginas se renderizan de forma dinámica a propósito.** Ver `SECURITY.md`:
el nonce de la CSP no puede existir en HTML prerenderizado. No añadas
`generateStaticParams` esperando estático ni quites `export const dynamic`.

**El temporizador nunca resta.** El estado guarda `endsAt`, un instante
absoluto; el restante siempre se deriva de `endsAt - now`. Cualquier cambio que
introduzca un contador decreciente reintroduce el desvío en pestañas de fondo.

**Cada dependencia nueva se justifica.** Hay una sola dependencia de producción
(`zod`). El almacén de estado, el acceso a IndexedDB y el motor de audio están
escritos a mano porque son pocas líneas y cada paquete es superficie de ataque.

## Comandos

```bash
npm run dev      # desarrollo
npm run build    # build de producción
npm run lint     # ESLint
npm run icons    # regenerar los PNG del manifiesto desde icon.svg
npx tsc --noEmit # comprobación de tipos
```

## Idioma

El código, los comentarios y los mensajes de commit van en español. Los
identificadores (nombres de variables, funciones y tipos) van en inglés, como es
convención en JavaScript.

El español es la fuente de verdad de los textos: `src/lib/i18n/dictionaries/es.ts`
define el tipo `Dictionary` y el inglés debe satisfacerlo, así que una clave
olvidada rompe la compilación en lugar de aparecer vacía en producción.

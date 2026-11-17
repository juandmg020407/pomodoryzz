<div align="center">

# pomodoryzz

**Tu espacio para concentrarte. Una cosa a la vez.**

Sin cuenta · sin servidor · sin seguimiento · sin funciones de pago

</div>

---

## Qué es

La pantalla principal muestra el reloj, los modos y el botón de empezar o
pausar. Las tareas se abren en un panel; el historial y las opciones avanzadas
están dentro de Ajustes. El logo es una silueta de un vencejo creada con el
modelo de generación de imágenes; su original y prompt están en `public/brand/`.

## Funciones

- **Duraciones editables** para concentración y descansos desde Ajustes.
- **Modo concentración:** tecla `F` para entrar y `Escape` para volver. La
  barra espaciadora inicia y pausa sin interferir con formularios y controles.
- **Tarea activa junto al reloj:** la primera se enfoca automáticamente; las
  tareas se pueden renombrar y completar desde el panel.
- **Panel de progreso:** minutos, sesiones, racha y actividad de la semana,
  calculados con los datos reales del navegador. Saltar una fase no cuenta como
  un pomodoro terminado.
- **Ciclos Pomodoro** configurables: concentración, descanso corto y descanso
  largo, con arranque automático opcional por separado para cada tipo.
- **Tareas anidadas con registro de tiempo.** Marcas una tarea como foco y los
  minutos se le suman solos. El total sube hasta las tareas padre, así que un
  proyecto muestra la suma real de todas sus subtareas sin que lleves la cuenta.
- **Rachas, meta diaria y sellos.** Un sello por pomodoro, uno grande al cumplir
  la meta del día, y una cadena de días consecutivos que aguanta hasta que pasa
  una jornada entera sin trabajar.
- **Ventana flotante** (Document Picture-in-Picture) que se mantiene sobre las
  demás ventanas, con el anillo en vivo y su propio botón de control.
- **Sonido ambiente** —lluvia, viento, río, noche— sintetizado en el navegador
  con la Web Audio API. Cero archivos de audio, cero peticiones de red.
- **Cuatro escenas de fondo** dibujadas en SVG, más tus propias fotos.
- **Instalable y funcional sin conexión** como aplicación (PWA).
- **Español e inglés**, con rutas y `hreflang` propios.

## Las tres decisiones técnicas que definen el proyecto

### 1. El temporizador no resta, ancla

Un `setInterval` que descuenta un segundo cada segundo se desvía: los
navegadores estrangulan los temporizadores de las pestañas en segundo plano
hasta una vez por minuto, y suspender el equipo lo detiene del todo.

Aquí el estado guarda `endsAt`, un instante absoluto del reloj del sistema, y el
tiempo restante **siempre** se deriva de `endsAt - now`. Un Web Worker marca el
ritmo para que la animación siga fluida con la pestaña oculta, pero aunque se
pierdan todos los pulsos la cuenta sigue siendo exacta. Cierra el portátil a
mitad de un pomodoro: al volver, la sesión está donde tocaba, y si venció
mientras no estabas, se acredita igual.

### 2. El reloj principal es ligero; el ensō se conserva en la ventana flotante

Un `stroke` tiene grosor constante: es una tubería. Un trazo de pincel nace fino
cuando las cerdas tocan el papel, engorda con la presión y se afila al
levantarse.

`src/components/enso/geometry.ts` genera el contorno recorriendo el borde
exterior con radio `r + w(t)/2` y volviendo por el interior con `r - w(t)/2`,
donde `w(t)` sigue un perfil de presión. Encima, un filtro de ruido fractal
desplaza los bordes para dar la irregularidad de las cerdas sobre la fibra, y
una máscara animada revela la pincelada de principio a fin.

### 3. La CSP obliga a renderizar en cada petición

La política de seguridad usa un nonce distinto por respuesta. Eso es
incompatible con el prerenderizado estático: el HTML se fabricaría durante el
build, donde no existe ningún nonce, y el navegador bloquearía todos los
scripts. La salida fácil —añadir `'unsafe-inline'`— desactiva precisamente la
protección contra XSS que justifica tener una CSP.

Se eligió pagar el render. Los detalles están en [`SECURITY.md`](./SECURITY.md).

## Seguridad y privacidad

No hay backend, ni cuentas, ni analítica, ni cookies, ni peticiones a terceros.
Lo que sí hay:

- **CSP estricta** con nonce por petición y `strict-dynamic`.
- **Validación con Zod** de todo lo que se lee de `localStorage`, que es
  territorio editable por el usuario y por cualquier extensión.
- **Verificación de imágenes por firma real** y recodificación completa en
  canvas, que descarta metadatos, datos anexados y archivos políglota.
- **Saneado de caracteres bidireccionales** en todo texto guardado, contra
  ataques *Trojan Source*.
- **Una sola dependencia de producción** (`zod`), con auditoría, CodeQL y
  Dependabot en CI.

Todo está detallado en [`SECURITY.md`](./SECURITY.md).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript en modo estricto ·
Tailwind CSS v4 · Zod

Sin librería de estado: el almacén usa `useSyncExternalStore` y son unas cien
líneas. Sin librería de animación: CSS y SVG bastan. Sin envoltorio de
IndexedDB: la API nativa se usa directamente.

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:3000
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build |
| `npm run lint` | ESLint |
| `npm run icons` | Regenera los iconos desde `public/brand/logo-original.png` |

Las convenciones del repositorio están en [`AGENTS.md`](./AGENTS.md).

## Estructura

```
src/
├── core/          Dominio puro: máquina del temporizador, árbol de tareas,
│                  rachas, esquemas de validación. Sin React ni DOM.
├── lib/           Infraestructura: persistencia, seguridad, audio, i18n.
├── features/      Timer, tareas, ajustes, desafío diario.
├── components/    Ensō, sellos hanko, escenas de fondo, primitivos.
├── workers/       El latido del temporizador.
└── proxy.ts       CSP con nonce y negociación de idioma.
```

## Licencia

MIT. Ver [`LICENSE`](./LICENSE).

La Técnica Pomodoro fue creada por Francesco Cirillo. Este proyecto no está
afiliado con él ni con ninguna marca relacionada.

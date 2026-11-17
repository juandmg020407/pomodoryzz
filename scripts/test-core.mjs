/* Pruebas de regresión con las herramientas que ya usa el proyecto. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";
import ts from "typescript";

const root = resolve(import.meta.dirname, "..");
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/"))
      return next(
        pathToFileURL(resolve(root, "src", specifier.slice(2)) + ".ts").href,
        context,
      );
    if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts")) {
      const url = new URL(specifier + ".ts", context.parentURL);
      if (existsSync(url)) return next(url.href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".ts")) return next(url, context);
    const source = ts.transpileModule(
      readFileSync(fileURLToPath(url), "utf8"),
      {
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
        },
      },
    ).outputText;
    return { format: "module", source, shortCircuit: true };
  },
});

const { createAppStore } = await import("../src/lib/store/store.ts");
const { createInitialState, start, pause, remainingAt } = await import(
  "../src/core/timer/machine.ts"
);
const { DEFAULT_SETTINGS } = await import("../src/core/timer/types.ts");
const { STORAGE_KEYS } = await import("../src/lib/storage/adapter.ts");
const { dayOf } = await import("../src/core/stats/streak.ts");
const { buildTree } = await import("../src/core/tasks/tree.ts");
const { sanitizeText } = await import("../src/core/text.ts");
const NOW = new Date(2026, 10, 17, 12).getTime();

function setup(seed = {}) {
  const data = new Map(Object.entries(seed));
  const adapter = {
    read(key, schema, fallback) {
      const result = schema.safeParse(data.get(key));
      return result.success ? result.data : fallback;
    },
    write(key, value) {
      data.set(key, structuredClone(value));
    },
    remove(key) {
      data.delete(key);
    },
    subscribe() {
      return () => {};
    },
    clearAll() {
      data.clear();
    },
  };
  const store = createAppStore(adapter);
  store.hydrate(NOW);
  return { store, data };
}

test("El reloj deriva del instante final incluso después de una suspensión", () => {
  const timer = start(createInitialState(), NOW);
  assert.equal(remainingAt(timer, NOW + 60_000), 24 * 60_000);
  assert.equal(remainingAt(timer, NOW + 3_600_000), 0);
  const paused = pause(timer, NOW + 10_000);
  const resumed = start(paused, NOW + 100_000);
  assert.equal(resumed.endsAt, NOW + 100_000 + 1_490_000);
});

test("Saltar una fase no inventa sesiones, rachas ni minutos", () => {
  const { store } = setup();
  store.toggleTimer(NOW);
  store.skipPhase(NOW + 20_000);
  assert.equal(store.getState().timer.mode, "shortBreak");
  assert.equal(store.getState().timer.roundPosition, 0);
  assert.equal(dayOf(store.getState().stats, NOW).completedFocus, 0);
  assert.equal(dayOf(store.getState().stats, NOW).focusMs, 0);
  assert.equal(store.getState().lastCompletion, null);
});

test("Un vencimiento duplicado o antiguo se acredita una sola vez", () => {
  const { store } = setup();
  store.toggleTimer(NOW);
  const end = store.getState().timer.endsAt;
  store.completePhase(end);
  store.completePhase(end);
  const today = dayOf(store.getState().stats, NOW);
  assert.equal(today.completedFocus, 1);
  assert.equal(today.completedShortBreaks, 0);
  assert.equal(today.focusMs, 25 * 60_000);
});

test("Un temporizador vencido se reconcilia al recuperar la página", () => {
  const saved = start(createInitialState(), NOW - 26 * 60_000);
  const { store } = setup({ [STORAGE_KEYS.timer]: saved });
  assert.equal(dayOf(store.getState().stats, NOW).completedFocus, 1);
  assert.equal(store.getState().timer.mode, "shortBreak");
});

test("Las tareas no reciben tiempo de más al suspender el equipo", (context) => {
  context.mock.method(Date, "now", () => NOW);
  const { store } = setup();
  store.addTask("Estudiar", null, NOW);
  store.focusTask(store.getState().tasks[0].id);
  store.toggleTimer(NOW);
  store.creditElapsed(NOW + 3_600_000);
  assert.equal(store.getState().tasks[0].trackedMs, 25 * 60_000);
  store.completePhase(NOW + 25 * 60_000);
  assert.equal(store.getState().tasks[0].trackedMs, 25 * 60_000);
});

test("Pausar después del vencimiento también respeta el límite real", (context) => {
  context.mock.method(Date, "now", () => NOW);
  const { store } = setup();
  store.addTask("Leer", null, NOW);
  store.focusTask(store.getState().tasks[0].id);
  store.toggleTimer(NOW);
  store.toggleTimer(NOW + 3_600_000);
  assert.equal(store.getState().tasks[0].trackedMs, 25 * 60_000);
});

test("Los descansos nunca acreditan minutos a una tarea", (context) => {
  context.mock.method(Date, "now", () => NOW);
  const { store } = setup();
  store.addTask("Leer", null, NOW);
  store.selectMode("shortBreak");
  store.focusTask(store.getState().tasks[0].id);
  store.toggleTimer(NOW);
  store.toggleTimer(NOW + 60_000);
  assert.equal(store.getState().tasks[0].trackedMs, 0);
});

test("Una tarea terminada deja de recibir tiempo", (context) => {
  context.mock.method(Date, "now", () => NOW + 60_000);
  const { store } = setup();
  store.addTask("Resolver ejercicio", null, NOW);
  const id = store.getState().tasks[0].id;
  store.focusTask(id);
  store.toggleTimer(NOW + 60_000);
  store.toggleTask(id);
  assert.equal(store.getState().focusedTaskId, null);
  store.creditElapsed(NOW + 120_000);
  assert.equal(store.getState().tasks[0].trackedMs, 0);
});

test("La duración activa no cambia al editar preferencias", () => {
  const { store } = setup();
  store.toggleTimer(NOW);
  const end = store.getState().timer.endsAt;
  store.updateSettings({ focusMinutes: 50 });
  assert.equal(store.getState().timer.endsAt, end);
  assert.equal(store.getState().settings.focusMinutes, 50);
  store.updateSettings({ focusMinutes: -4 });
  assert.equal(store.getState().settings.focusMinutes, 50);
});

test("Los datos persistidos manipulados degradan a valores válidos", () => {
  const { store } = setup({
    [STORAGE_KEYS.settings]: { focusMinutes: -3 },
    [STORAGE_KEYS.tasks]: [{ title: "inválida" }],
    [STORAGE_KEYS.timer]: { mode: "inventado" },
  });
  assert.deepEqual(store.getState().settings, DEFAULT_SETTINGS);
  assert.equal(store.getState().tasks.length, 0);
  assert.equal(store.getState().timer.mode, "focus");
});

test("Las subtareas conservan edición, orden y totales acumulados", () => {
  const { store } = setup();
  store.addTask("Proyecto", null, NOW);
  const parent = store.getState().tasks[0].id;
  store.addTask("Capítulo 1", parent, NOW);
  const child = store.getState().tasks[1].id;
  store.renameTask(child, "  Repasar capítulo 1  ");
  const tree = buildTree(store.getState().tasks);
  assert.equal(tree[0].children[0].title, "Repasar capítulo 1");
  assert.equal(tree[0].children[0].depth, 1);
});

test("La normalización elimina controles y los saltos de línea", () => {
  assert.equal(sanitizeText("  hola\u202E\n mundo  ", 100), "hola mundo");
});

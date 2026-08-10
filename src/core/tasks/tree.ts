import { sanitizeText } from "@/lib/security/sanitize";

import {
  MAX_TASKS,
  MAX_TASK_DEPTH,
  MAX_TASK_TITLE_LENGTH,
  type Task,
  type TaskNode,
} from "./types";

function newId(): string {
  // `randomUUID` está en todos los navegadores objetivo bajo HTTPS; el fallback
  // cubre contextos no seguros durante el desarrollo en red local.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Profundidad de una tarea contando saltos hasta la raíz. */
export function depthOf(taskId: string, tasks: readonly Task[]): number {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  let depth = 0;
  let current = byId.get(taskId)?.parentId ?? null;

  // El tope de iteraciones protege frente a un ciclo padre-hijo corrupto en disco.
  while (current !== null && depth <= MAX_TASK_DEPTH + 1) {
    depth += 1;
    current = byId.get(current)?.parentId ?? null;
  }
  return depth;
}

/** Cadena de ancestros de una tarea, de padre inmediato hacia la raíz. */
export function ancestorsOf(taskId: string, tasks: readonly Task[]): string[] {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const result: string[] = [];
  let current = byId.get(taskId)?.parentId ?? null;

  while (current !== null && result.length <= MAX_TASK_DEPTH + 1) {
    result.push(current);
    current = byId.get(current)?.parentId ?? null;
  }
  return result;
}

/** Ids de una tarea y de todos sus descendientes. */
export function descendantsOf(taskId: string, tasks: readonly Task[]): Set<string> {
  const childrenByParent = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.parentId === null) continue;
    const siblings = childrenByParent.get(task.parentId) ?? [];
    siblings.push(task);
    childrenByParent.set(task.parentId, siblings);
  }

  const collected = new Set<string>([taskId]);
  const queue = [taskId];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const child of childrenByParent.get(current) ?? []) {
      if (collected.has(child.id)) continue;
      collected.add(child.id);
      queue.push(child.id);
    }
  }
  return collected;
}

/**
 * Reconstruye el árbol y calcula los totales acumulados.
 *
 * Los totales se resuelven de abajo arriba en una sola pasada recursiva, de
 * modo que un proyecto muestra siempre la suma real de todas sus subtareas.
 */
export function buildTree(tasks: readonly Task[]): TaskNode[] {
  const childrenByParent = new Map<string | null, Task[]>();

  for (const task of tasks) {
    const siblings = childrenByParent.get(task.parentId) ?? [];
    siblings.push(task);
    childrenByParent.set(task.parentId, siblings);
  }

  for (const siblings of childrenByParent.values()) {
    siblings.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  }

  const visited = new Set<string>();

  function build(parentId: string | null, depth: number): TaskNode[] {
    const siblings = childrenByParent.get(parentId) ?? [];

    return siblings.flatMap((task) => {
      // Corta ciclos si el archivo guardado estuviera corrupto.
      if (visited.has(task.id)) return [];
      visited.add(task.id);

      const children = depth < MAX_TASK_DEPTH ? build(task.id, depth + 1) : [];
      const totalTrackedMs =
        task.trackedMs +
        children.reduce((sum, child) => sum + child.totalTrackedMs, 0);

      return [{ ...task, children, depth, totalTrackedMs }];
    });
  }

  return build(null, 0);
}

/** Tiempo total de una tarea incluyendo el de sus descendientes. */
export function totalTrackedMs(taskId: string, tasks: readonly Task[]): number {
  const ids = descendantsOf(taskId, tasks);
  return tasks
    .filter((task) => ids.has(task.id))
    .reduce((sum, task) => sum + task.trackedMs, 0);
}

/**
 * Crea una tarea. Devuelve la lista sin cambios si el título queda vacío tras
 * sanear, si se supera el tope de tareas o si se excede la profundidad máxima.
 */
export function addTask(
  tasks: readonly Task[],
  rawTitle: string,
  parentId: string | null,
  now: number,
): Task[] {
  const title = sanitizeText(rawTitle, MAX_TASK_TITLE_LENGTH);
  if (title.length === 0) return [...tasks];
  if (tasks.length >= MAX_TASKS) return [...tasks];

  if (parentId !== null) {
    const parentExists = tasks.some((task) => task.id === parentId);
    if (!parentExists) return [...tasks];
    if (depthOf(parentId, tasks) >= MAX_TASK_DEPTH) return [...tasks];
  }

  const siblings = tasks.filter((task) => task.parentId === parentId);
  const order = siblings.reduce((max, task) => Math.max(max, task.order), -1) + 1;

  return [
    ...tasks,
    {
      id: newId(),
      title,
      parentId,
      done: false,
      trackedMs: 0,
      createdAt: now,
      order,
    },
  ];
}

export function renameTask(
  tasks: readonly Task[],
  taskId: string,
  rawTitle: string,
): Task[] {
  const title = sanitizeText(rawTitle, MAX_TASK_TITLE_LENGTH);
  if (title.length === 0) return [...tasks];

  return tasks.map((task) => (task.id === taskId ? { ...task, title } : task));
}

/** Elimina una tarea junto con toda su descendencia. */
export function removeTask(tasks: readonly Task[], taskId: string): Task[] {
  const doomed = descendantsOf(taskId, tasks);
  return tasks.filter((task) => !doomed.has(task.id));
}

/**
 * Marca o desmarca una tarea. Al completar una tarea con subtareas, estas se
 * completan también: dar por cerrado un proyecto con hijos abiertos sería
 * inconsistente.
 */
export function toggleTask(tasks: readonly Task[], taskId: string): Task[] {
  const target = tasks.find((task) => task.id === taskId);
  if (!target) return [...tasks];

  const done = !target.done;
  const affected = done ? descendantsOf(taskId, tasks) : new Set([taskId]);

  return tasks.map((task) =>
    affected.has(task.id) ? { ...task, done } : task,
  );
}

/**
 * Suma tiempo trabajado a una tarea.
 *
 * Solo se escribe en la tarea enfocada. Los ancestros no se tocan porque su
 * total es siempre derivado, nunca almacenado.
 */
export function creditTime(
  tasks: readonly Task[],
  taskId: string,
  deltaMs: number,
): Task[] {
  if (deltaMs <= 0) return [...tasks];

  return tasks.map((task) =>
    task.id === taskId
      ? { ...task, trackedMs: task.trackedMs + deltaMs }
      : task,
  );
}

/** Mueve una tarea una posición arriba o abajo entre sus hermanas. */
export function moveTask(
  tasks: readonly Task[],
  taskId: string,
  direction: -1 | 1,
): Task[] {
  const target = tasks.find((task) => task.id === taskId);
  if (!target) return [...tasks];

  const siblings = tasks
    .filter((task) => task.parentId === target.parentId)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

  const index = siblings.findIndex((task) => task.id === taskId);
  const swapIndex = index + direction;
  const neighbour = siblings[swapIndex];
  if (!neighbour) return [...tasks];

  return tasks.map((task) => {
    if (task.id === target.id) return { ...task, order: neighbour.order };
    if (task.id === neighbour.id) return { ...task, order: target.order };
    return task;
  });
}

export function clearCompleted(tasks: readonly Task[]): Task[] {
  const doomed = new Set<string>();
  for (const task of tasks) {
    if (task.done) {
      for (const id of descendantsOf(task.id, tasks)) doomed.add(id);
    }
  }
  return tasks.filter((task) => !doomed.has(task.id));
}

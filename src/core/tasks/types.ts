/**
 * Una tarea del panel lateral.
 *
 * Las tareas se guardan en una lista plana con `parentId` en vez de anidadas.
 * Es más fácil de validar, de persistir y de reordenar, y el árbol se
 * reconstruye en memoria cuando hace falta pintarlo.
 */
export interface Task {
  id: string;
  title: string;
  /** `null` para las tareas de primer nivel. */
  parentId: string | null;
  done: boolean;
  /**
   * Milisegundos acumulados DIRECTAMENTE en esta tarea.
   *
   * Los totales de un proyecto no se guardan: se calculan sumando este campo en
   * todos sus descendientes. Así nunca puede haber un padre desincronizado con
   * sus hijos.
   */
  trackedMs: number;
  createdAt: number;
  /** Posición dentro de su nivel. */
  order: number;
}

/** Nodo del árbol reconstruido en memoria para pintar la lista. */
export interface TaskNode extends Task {
  children: TaskNode[];
  depth: number;
  /** Tiempo propio más el de todos los descendientes. */
  totalTrackedMs: number;
}

/** Anidar más allá de esto convierte la lista en algo ilegible. */
export const MAX_TASK_DEPTH = 2;

export const MAX_TASK_TITLE_LENGTH = 120;

/** Tope defensivo: evita que un import malicioso o un bug llene el almacenamiento. */
export const MAX_TASKS = 500;

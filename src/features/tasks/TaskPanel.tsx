"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { buildTree } from "@/core/tasks/tree";
import {
  MAX_TASKS,
  MAX_TASK_DEPTH,
  MAX_TASK_TITLE_LENGTH,
  type TaskNode,
} from "@/core/tasks/types";
import { formatTracked } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";

export function TaskPanel() {
  const { t } = useI18n();
  const actions = useActions();
  const tasks = useAppSelector((state) => state.tasks);
  const focusedTaskId = useAppSelector((state) => state.focusedTaskId);
  const [draft, setDraft] = useState("");
  const tree = useMemo(() => buildTree(tasks), [tasks]);
  const doneCount = tasks.filter((task) => task.done).length;
  const limitReached = tasks.length >= MAX_TASKS;

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    if (!draft.trim() || limitReached) return;
    const previousIds = new Set(tasks.map((task) => task.id));
    actions.addTask(draft, null, Date.now());
    // La primera tarea queda lista para registrar tiempo sin un clic adicional.
    if (tasks.length === 0) {
      const created = actions
        .getState()
        .tasks.find((task) => !previousIds.has(task.id));
      if (created) actions.focusTask(created.id);
    }
    setDraft("");
  }

  return (
    <section className="tasks-panel" aria-labelledby="tasks-heading">
      <header className="tasks-header">
        <div className="section-heading">
          <Icon name="check" width="18" height="18" />
          <h2 id="tasks-heading">{t.tasks.title}</h2>
          <span className="task-count">{tasks.length - doneCount}</span>
        </div>
        <span className="task-done-count">
          {doneCount}/{tasks.length}
        </span>
      </header>
      <p className="tasks-subtitle">{t.workspace.taskHint}</p>
      <form onSubmit={handleSubmit} className="task-form">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_TASK_TITLE_LENGTH}
          placeholder={t.tasks.placeholder}
          aria-label={t.tasks.placeholder}
          disabled={limitReached}
        />
        <button
          type="submit"
          aria-label={t.tasks.add}
          title={t.tasks.add}
          disabled={!draft.trim() || limitReached}
        >
          <Icon name="plus" width="18" height="18" />
        </button>
      </form>
      {limitReached && (
        <p className="task-limit" role="status">
          {t.workspace.taskLimit}
        </p>
      )}
      <div className="task-list scrollbar-ink">
        {tree.length === 0 ? (
          <div className="tasks-empty">
            <span className="empty-task-art" aria-hidden="true">
              <Icon name="check" width="28" height="28" />
              <i />
              <i />
            </span>
            <h3>{t.workspace.emptyTitle}</h3>
            <p>{t.workspace.emptyBody}</p>
          </div>
        ) : (
          <ul aria-label={t.tasks.ariaList}>
            {tree.map((node) => (
              <TaskRow key={node.id} node={node} focusedId={focusedTaskId} />
            ))}
          </ul>
        )}
      </div>
      {doneCount > 0 && (
        <footer className="tasks-footer">
          <span>
            {doneCount} {t.tasks.completed}
          </span>
          <button onClick={() => actions.clearCompletedTasks()}>
            {t.tasks.clearCompleted}
          </button>
        </footer>
      )}
    </section>
  );
}

function TaskRow({
  node,
  focusedId,
}: {
  node: TaskNode;
  focusedId: string | null;
}) {
  const { t } = useI18n();
  const actions = useActions();
  const [adding, setAdding] = useState(false);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);
  const cancelled = useRef(false);
  const isFocused = node.id === focusedId;
  const canNest = node.depth < MAX_TASK_DEPTH;

  function submitSubtask(event: FormEvent): void {
    event.preventDefault();
    if (!subtaskDraft.trim()) return;
    actions.addTask(subtaskDraft, node.id, Date.now());
    setSubtaskDraft("");
    setAdding(false);
  }
  function saveTitle(): void {
    if (!cancelled.current && titleDraft.trim())
      actions.renameTask(node.id, titleDraft);
    setEditing(false);
  }

  return (
    <li>
      <div
        className={`task-row ${isFocused ? "is-active" : ""} ${node.done ? "is-done" : ""}`}
        style={{ marginLeft: `${node.depth * 12}px` }}
      >
        <button
          className="task-checkbox"
          onClick={() => actions.toggleTask(node.id)}
          role="checkbox"
          aria-checked={node.done}
          aria-label={node.title}
        >
          {node.done && <Icon name="check" width="12" height="12" />}
        </button>
        {editing ? (
          <form
            className="task-rename"
            onSubmit={(event) => {
              event.preventDefault();
              saveTitle();
            }}
          >
            <input
              autoFocus
              value={titleDraft}
              maxLength={MAX_TASK_TITLE_LENGTH}
              aria-label={t.tasks.rename}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={saveTitle}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  cancelled.current = true;
                  setEditing(false);
                }
              }}
            />
          </form>
        ) : (
          <button
            className="task-title"
            onClick={() => {
              if (!node.done) actions.focusTask(node.id);
            }}
            aria-pressed={isFocused}
            title={
              node.done
                ? node.title
                : isFocused
                  ? t.tasks.unfocus
                  : t.tasks.focus
            }
          >
            {node.title}
            {isFocused && !node.done && <span>{t.tasks.focused}</span>}
          </button>
        )}
        {node.totalTrackedMs > 0 && (
          <span className="task-time" title={t.tasks.tracked}>
            {formatTracked(node.totalTrackedMs, {
              hours: t.common.hours,
              minutes: t.common.minutes,
            })}
          </span>
        )}
        <details className="task-menu">
          <summary aria-label={`${t.settings.title}: ${node.title}`}>
            ···
          </summary>
          <div className="task-menu-items">
            <button
              onClick={() => {
                setTitleDraft(node.title);
                cancelled.current = false;
                setEditing(true);
              }}
            >
              {t.tasks.rename}
            </button>
            {canNest && (
              <button onClick={() => setAdding((value) => !value)}>
                {t.tasks.addSubtask}
              </button>
            )}
            <button onClick={() => actions.moveTask(node.id, -1)}>
              {t.tasks.moveUp}
            </button>
            <button onClick={() => actions.moveTask(node.id, 1)}>
              {t.tasks.moveDown}
            </button>
            <button
              className="danger"
              onClick={() => actions.removeTask(node.id)}
            >
              {t.tasks.remove}
            </button>
          </div>
        </details>
      </div>
      {adding && (
        <form
          onSubmit={submitSubtask}
          className="subtask-form"
          style={{ marginLeft: `${(node.depth + 1) * 12}px` }}
        >
          <input
            autoFocus
            value={subtaskDraft}
            maxLength={MAX_TASK_TITLE_LENGTH}
            onChange={(event) => setSubtaskDraft(event.target.value)}
            placeholder={t.tasks.subtaskPlaceholder}
            aria-label={t.tasks.subtaskPlaceholder}
            onKeyDown={(event) => {
              if (event.key === "Escape") setAdding(false);
            }}
          />
          <button type="submit" aria-label={t.tasks.add}>
            <Icon name="plus" width="16" height="16" />
          </button>
        </form>
      )}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <TaskRow key={child.id} node={child} focusedId={focusedId} />
          ))}
        </ul>
      )}
    </li>
  );
}

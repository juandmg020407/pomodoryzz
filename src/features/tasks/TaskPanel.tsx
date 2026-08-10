"use client";

import { useMemo, useState, type FormEvent } from "react";

import { buildTree } from "@/core/tasks/tree";
import { MAX_TASK_DEPTH, MAX_TASK_TITLE_LENGTH, type TaskNode } from "@/core/tasks/types";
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

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    if (draft.trim().length === 0) return;
    actions.addTask(draft, null, Date.now());
    setDraft("");
  }

  return (
    <section className="flex min-h-0 flex-col" aria-labelledby="tasks-heading">
      <header className="flex items-baseline justify-between gap-3 px-1 pb-3">
        <h2 id="tasks-heading" className="eyebrow">
          {t.tasks.title}
        </h2>
        <span className="kanji text-sm text-[var(--text-faint)]">
          {t.tasks.kanji}
        </span>
      </header>

      <form onSubmit={handleSubmit} className="flex gap-2 px-1">
        <input
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          maxLength={MAX_TASK_TITLE_LENGTH}
          placeholder={t.tasks.placeholder}
          aria-label={t.tasks.placeholder}
          className="min-w-0 flex-1 rounded-[2px] border border-[var(--paper-edge)] bg-[var(--paper-1)] px-3 py-2 text-sm text-[var(--text-strong)] outline-none transition-colors placeholder:text-[var(--text-faint)] focus:border-[var(--accent)] focus:bg-[var(--paper-2)]"
        />
        <button
          type="submit"
          disabled={draft.trim().length === 0}
          className="shrink-0 rounded-[2px] border border-[var(--paper-edge)] px-3 text-xs uppercase tracking-[0.18em] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-strong)] disabled:opacity-30"
        >
          {t.tasks.add}
        </button>
      </form>

      <div className="scrollbar-ink mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        {tree.length === 0 ? (
          <p className="px-1 py-6 text-sm leading-relaxed text-[var(--text-faint)]">
            {t.tasks.empty}
            <span className="mt-2 block text-xs">{t.tasks.emptyHint}</span>
          </p>
        ) : (
          <ul aria-label={t.tasks.ariaList} className="space-y-0.5">
            {tree.map((node) => (
              <TaskRow key={node.id} node={node} focusedId={focusedTaskId} />
            ))}
          </ul>
        )}
      </div>

      {doneCount > 0 && (
        <footer className="mt-2 flex items-center justify-between px-1 pt-2 text-[0.6875rem] text-[var(--text-faint)]">
          <span>
            {doneCount} {t.tasks.completed}
          </span>
          <button
            onClick={() => {
              actions.clearCompletedTasks();
            }}
            className="uppercase tracking-[0.16em] transition-colors hover:text-[var(--color-shu)]"
          >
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

  const isFocused = node.id === focusedId;
  const canNest = node.depth < MAX_TASK_DEPTH;

  function submitSubtask(event: FormEvent): void {
    event.preventDefault();
    if (subtaskDraft.trim().length === 0) return;
    actions.addTask(subtaskDraft, node.id, Date.now());
    setSubtaskDraft("");
    setAdding(false);
  }

  return (
    <li>
      <div
        className={`group relative flex items-center gap-2 rounded-[2px] py-1.5 pr-1 transition-colors ${
          isFocused ? "bg-[var(--paper-2)]" : "hover:bg-[var(--paper-1)]"
        }`}
        style={{ paddingLeft: `${node.depth * 16 + 8}px` }}
      >
        {/* Trazo de tinta que marca la tarea enfocada. */}
        {isFocused && (
          <span
            className="absolute top-1 bottom-1 left-0 w-[2px] rounded-full"
            style={{ background: "var(--accent)" }}
            aria-hidden="true"
          />
        )}

        <button
          onClick={() => {
            actions.toggleTask(node.id);
          }}
          role="checkbox"
          aria-checked={node.done}
          aria-label={node.title}
          className={`grid h-4 w-4 shrink-0 place-items-center rounded-[1px] border transition-colors ${
            node.done
              ? "border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_35%,transparent)]"
              : "border-[var(--paper-edge)] hover:border-[var(--text-muted)]"
          }`}
        >
          {node.done && (
            <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden="true">
              <path
                d="M2 6.4 L4.6 9 L10 3"
                fill="none"
                stroke="var(--text-strong)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>

        <button
          onClick={() => {
            actions.focusTask(node.id);
          }}
          title={isFocused ? t.tasks.unfocus : t.tasks.focus}
          className={`min-w-0 flex-1 truncate text-left text-sm transition-colors ${
            node.done
              ? "text-[var(--text-faint)] line-through decoration-[var(--text-faint)]"
              : isFocused
                ? "text-[var(--text-strong)]"
                : "text-[var(--text)] hover:text-[var(--text-strong)]"
          }`}
        >
          {node.title}
        </button>

        {node.totalTrackedMs > 0 && (
          <span
            className="shrink-0 text-[0.6875rem] tabular-nums text-[var(--text-faint)]"
            title={t.tasks.tracked}
          >
            {formatTracked(node.totalTrackedMs, {
              hours: t.common.hours,
              minutes: t.common.minutes,
            })}
          </span>
        )}

        {/* Acciones: ocultas hasta que la fila recibe el foco o el puntero. */}
        <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          {canNest && (
            <IconButton
              label={t.tasks.addSubtask}
              onClick={() => {
                setAdding((value) => !value);
              }}
            >
              <path d="M6 2.5v7M2.5 6h7" />
            </IconButton>
          )}
          <IconButton
            label={t.tasks.moveUp}
            onClick={() => {
              actions.moveTask(node.id, -1);
            }}
          >
            <path d="M3 7.5 L6 4 L9 7.5" />
          </IconButton>
          <IconButton
            label={t.tasks.moveDown}
            onClick={() => {
              actions.moveTask(node.id, 1);
            }}
          >
            <path d="M3 4.5 L6 8 L9 4.5" />
          </IconButton>
          <IconButton
            label={t.tasks.remove}
            danger
            onClick={() => {
              actions.removeTask(node.id);
            }}
          >
            <path d="M3 3l6 6M9 3l-6 6" />
          </IconButton>
        </span>
      </div>

      {adding && (
        <form
          onSubmit={submitSubtask}
          style={{ paddingLeft: `${(node.depth + 1) * 16 + 8}px` }}
          className="py-1 pr-1"
        >
          <input
            autoFocus
            value={subtaskDraft}
            onChange={(event) => {
              setSubtaskDraft(event.target.value);
            }}
            onBlur={() => {
              if (subtaskDraft.trim().length === 0) setAdding(false);
            }}
            maxLength={MAX_TASK_TITLE_LENGTH}
            placeholder={t.tasks.subtaskPlaceholder}
            aria-label={t.tasks.subtaskPlaceholder}
            className="w-full rounded-[2px] border border-[var(--paper-edge)] bg-[var(--paper-1)] px-2 py-1 text-xs text-[var(--text-strong)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
          />
        </form>
      )}

      {node.children.length > 0 && (
        <ul className="space-y-0.5">
          {node.children.map((child) => (
            <TaskRow key={child.id} node={child} focusedId={focusedId} />
          ))}
        </ul>
      )}
    </li>
  );
}

function IconButton({
  label,
  onClick,
  danger = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid h-5 w-5 place-items-center rounded-[1px] text-[var(--text-faint)] transition-colors ${
        danger
          ? "hover:bg-[color-mix(in_oklab,var(--color-shu)_20%,transparent)] hover:text-[var(--color-shu-bright)]"
          : "hover:bg-[var(--paper-2)] hover:text-[var(--text-strong)]"
      }`}
    >
      <svg
        viewBox="0 0 12 12"
        className="h-3 w-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}

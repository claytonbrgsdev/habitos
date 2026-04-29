"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Task } from "./WeeklyCalendar";
import { FIXED_HABIT_LABELS, FixedHabitType } from "@/lib/types";

interface TaskCardProps {
  task: Task;
  onUpdate: (changes: Partial<Task>) => Promise<void>;
  onDelete: () => Promise<void>;
}

// ─── Inline time editor ───────────────────────────────────────────────────────
function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function commit() {
    setEditing(false);
    const v = draft.trim();
    if (v !== value) onChange(v || "");
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { setDraft(value); setEditing(false); }
        }}
        placeholder="--:--"
        style={{ fontSize: "16px" }}
        className="w-11 bg-transparent outline-none border-b border-foreground/25 tabular-nums text-foreground/70 font-mono text-xs"
      />
    );
  }

  return (
    <button
      onClick={e => { e.stopPropagation(); setEditing(true); }}
      className={cn(
        "text-xs tabular-nums transition-colors shrink-0 font-mono touch-manipulation",
        value ? "text-foreground/60 hover:text-foreground" : "text-foreground/25 hover:text-foreground/50"
      )}
    >
      {value || "—:—"}
    </button>
  );
}

// ─── Inline title editor ──────────────────────────────────────────────────────
function InlineTitle({
  value, onChange, placeholder, className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function commit() {
    setEditing(false);
    const v = draft.trim();
    if (v && v !== value.trim()) onChange(v);
    else setDraft(value);
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { setDraft(value); setEditing(false); }
        }}
        style={{ fontSize: "16px" }}
        className={cn("bg-transparent outline-none w-full border-b border-foreground/20 pb-px", className)}
      />
    );
  }

  return (
    <span
      onClick={e => { e.stopPropagation(); setEditing(true); }}
      className={cn("cursor-text block truncate", !value && "text-foreground/25", className)}
    >
      {value || placeholder}
    </span>
  );
}

// ─── Task card ────────────────────────────────────────────────────────────────
export function TaskCard({ task, onUpdate, onDelete }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const isFixed = task.isFixed;
  const label = isFixed && task.fixedHabitType
    ? FIXED_HABIT_LABELS[task.fixedHabitType as FixedHabitType]
    : task.title;

  async function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    await onUpdate({ completed: !task.completed });
  }

  return (
    <div
      className={cn("group py-1.5 transition-opacity", task.completed && "opacity-35")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setConfirmDel(false); }}
      onClick={() => { if (!isFixed) setExpanded(v => !v); }}
    >
      <div className="flex items-start gap-2">
        {/* Completion toggle — padded for mobile tap */}
        <button
          onClick={toggle}
          className="shrink-0 flex items-start justify-center p-2 -m-2 mt-0 touch-manipulation"
        >
          <span className={cn(
            "mt-[5px] block w-[7px] h-[7px] rounded-full border-[1.5px] transition-all",
            task.completed
              ? "bg-foreground/60 border-foreground/60"
              : isFixed
                ? "border-foreground/25 hover:border-foreground/50"
                : "border-foreground/35 hover:border-foreground/70"
          )} />
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {isFixed ? (
            <div className="flex items-baseline gap-1.5 min-w-0">
              <TimeInput
                value={task.scheduledTime ?? ""}
                onChange={v => onUpdate({ scheduledTime: v || null })}
              />
              <span className="text-xs text-foreground/55 font-medium truncate">{label}</span>
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-1.5 min-w-0">
                <InlineTitle
                  value={task.title}
                  onChange={v => onUpdate({ title: v })}
                  className="text-sm font-semibold text-foreground/85 leading-snug"
                />
                {task.scheduledTime && (
                  <TimeInput
                    value={task.scheduledTime}
                    onChange={v => onUpdate({ scheduledTime: v || null })}
                  />
                )}
              </div>
              {task.description && !expanded && (
                <p className="text-xs text-foreground/45 mt-0.5 truncate">{task.description}</p>
              )}
            </>
          )}
        </div>

        {/* Delete */}
        {!isFixed && hovered && (
          <button
            onClick={e => { e.stopPropagation(); if (!confirmDel) setConfirmDel(true); else onDelete(); }}
            className={cn(
              "shrink-0 text-xs font-bold transition-colors mt-px leading-none touch-manipulation",
              confirmDel ? "text-foreground/60" : "text-foreground/20 hover:text-foreground/50"
            )}
            title={confirmDel ? "Confirmar" : "Remover"}
          >
            ×
          </button>
        )}
      </div>

      {/* Expanded detail */}
      {!isFixed && expanded && (
        <div className="ml-4 mt-2 space-y-2 pb-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 shrink-0">horário</span>
            <TimeInput
              value={task.scheduledTime ?? ""}
              onChange={v => onUpdate({ scheduledTime: v || null })}
            />
          </div>
          <div className="flex items-start gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 shrink-0 mt-px">descrição</span>
            <InlineTitle
              value={task.description ?? ""}
              onChange={v => onUpdate({ description: v || null })}
              placeholder="adicionar..."
              className="text-xs text-foreground/55"
            />
          </div>
          <div className="flex items-start gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 shrink-0 mt-px">meta</span>
            <InlineTitle
              value={task.goalValue ?? ""}
              onChange={v => onUpdate({ goalValue: v || null })}
              placeholder="adicionar..."
              className="text-xs text-foreground/55"
            />
          </div>
        </div>
      )}
    </div>
  );
}

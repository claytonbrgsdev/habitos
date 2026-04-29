"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FIXED_HABIT_LABELS, FixedHabitType } from "@/lib/types";

export interface TodayTask {
  id: string;
  title: string;
  isFixed: boolean;
  fixedHabitType?: string | null;
  scheduledTime?: string | null;
  goalValue?: string | null;
  completed: boolean;
}

const SLEEP_TYPES = new Set(["WAKE_UP", "BEDTIME"]);

function TimeField({
  label,
  value,
  onSave,
  dimmed,
}: {
  label: string;
  value: string;
  onSave?: (v: string) => void;
  dimmed?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  function commit() { if (draft !== value && onSave) onSave(draft); }

  return (
    <div className="flex items-center gap-1">
      <span className="text-[9px] font-black uppercase tracking-widest text-foreground/25">{label}</span>
      {onSave ? (
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          placeholder="--:--"
          style={{ fontSize: "16px" }}
          className="w-12 tabular-nums font-mono text-xs bg-transparent outline-none border-b border-foreground/20 focus:border-foreground/40 text-center placeholder:text-foreground/20 text-foreground/60 touch-manipulation"
        />
      ) : (
        <span className={cn("text-xs tabular-nums font-mono font-semibold", dimmed ? "text-foreground/40" : "text-foreground/70")}>
          {value || "—:—"}
        </span>
      )}
    </div>
  );
}

export function TodaySection({
  fixedTasks: initFixed,
  customTasks: initCustom,
}: {
  fixedTasks: TodayTask[];
  customTasks: TodayTask[];
}) {
  const [fixedTasks, setFixedTasks] = useState(initFixed);
  const [customTasks, setCustomTasks] = useState(initCustom);

  async function patch(id: string, changes: Record<string, unknown>) {
    const res = await fetch(`/api/tarefas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    return (await res.json()).task;
  }

  async function toggleFixed(id: string) {
    const t = fixedTasks.find(t => t.id === id);
    if (!t) return;
    const updated = await patch(id, { completed: !t.completed });
    if (updated) setFixedTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
  }

  async function toggleCustom(id: string) {
    const t = customTasks.find(t => t.id === id);
    if (!t) return;
    const updated = await patch(id, { completed: !t.completed });
    if (updated) setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
  }

  async function logTime(id: string, goalValue: string) {
    const updated = await patch(id, { goalValue: goalValue || null });
    if (updated) setFixedTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
  }

  if (fixedTasks.length === 0 && customTasks.length === 0) {
    return <p className="text-sm text-foreground/40 font-medium">Nenhuma tarefa para hoje.</p>;
  }

  return (
    <div className="space-y-1">
      {fixedTasks.map(t => {
        const label = t.fixedHabitType
          ? FIXED_HABIT_LABELS[t.fixedHabitType as FixedHabitType]
          : t.title;
        const isSleep = !!t.fixedHabitType && SLEEP_TYPES.has(t.fixedHabitType);
        const regLabel = t.fixedHabitType === "WAKE_UP" ? "acordei" : "dormi";

        return (
          <div
            key={t.id}
            className={cn(
              "flex items-start gap-3 px-3 py-3 rounded-lg transition-opacity",
              isSleep ? "min-h-[52px]" : "min-h-[44px] items-center",
              t.completed ? "opacity-40" : "bg-foreground/[0.03]"
            )}
          >
            <button
              onClick={() => toggleFixed(t.id)}
              className="shrink-0 flex items-center justify-center w-8 h-8 -m-1 mt-0 touch-manipulation"
            >
              <span className={cn(
                "block w-2.5 h-2.5 rounded-full border-2 transition-all",
                t.completed
                  ? "bg-foreground border-foreground"
                  : "border-foreground/30 hover:border-foreground/60"
              )} />
            </button>
            <div className="flex-1 min-w-0">
              <span className={cn("text-sm font-semibold block", t.completed && "line-through text-foreground/50")}>{label}</span>
              {isSleep && (
                <div className="flex items-center gap-4 mt-1.5">
                  <TimeField label="meta" value={t.scheduledTime ?? ""} dimmed />
                  <TimeField
                    label={t.fixedHabitType === "WAKE_UP" ? "acordei" : "dormi"}
                    value={t.goalValue ?? ""}
                    onSave={v => logTime(t.id, v)}
                  />
                </div>
              )}
            </div>
            {!isSleep && t.scheduledTime && (
              <span className="text-xs text-foreground/40 tabular-nums font-mono shrink-0">{t.scheduledTime}</span>
            )}
          </div>
        );
      })}

      {customTasks.length > 0 && fixedTasks.length > 0 && (
        <div className="h-3" />
      )}

      {customTasks.map(t => (
        <div
          key={t.id}
          className={cn(
            "flex items-center gap-3 px-3 py-3 rounded-lg transition-opacity min-h-[44px]",
            t.completed ? "opacity-40" : "bg-foreground/[0.03]"
          )}
        >
          <button
            onClick={() => toggleCustom(t.id)}
            className="shrink-0 flex items-center justify-center w-8 h-8 -m-1 touch-manipulation"
          >
            <span className={cn(
              "block w-2.5 h-2.5 rounded-full border-2 transition-all",
              t.completed
                ? "bg-foreground border-foreground"
                : "border-foreground/30 hover:border-foreground/60"
            )} />
          </button>
          <span className={cn("text-sm font-semibold flex-1", t.completed && "line-through text-foreground/50")}>
            {t.title}
          </span>
          {t.scheduledTime && (
            <span className="text-xs text-foreground/40 tabular-nums font-mono shrink-0">{t.scheduledTime}</span>
          )}
        </div>
      ))}
    </div>
  );
}

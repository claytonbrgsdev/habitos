"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Task } from "./WeeklyCalendar";
import { TaskCard } from "./TaskCard";
import { cn } from "@/lib/utils";
import { groupAndSort, PERIOD_ORDER, PERIOD_LABELS, Period } from "@/lib/periods";

interface DayColumnProps {
  dayIndex: number;
  dayName: string;
  date: Date;
  isToday: boolean;
  tasks: Task[];
  onTaskUpdate: (taskId: string, changes: Partial<Task>) => Promise<void>;
  onTaskAdd: (data: Omit<Task, "id" | "isFixed" | "completed" | "sortOrder" | "dayIndex">) => Promise<void>;
  onTaskDelete: (taskId: string) => Promise<void>;
}

function PeriodSection({
  period,
  tasks,
  onTaskUpdate,
  onTaskDelete,
}: {
  period: Period;
  tasks: Task[];
  onTaskUpdate: (taskId: string, changes: Partial<Task>) => Promise<void>;
  onTaskDelete: (taskId: string) => Promise<void>;
}) {
  if (tasks.length === 0) return null;

  return (
    <div>
      {/* Period label: ultra-compact, barely-there */}
      <div className="flex items-center gap-1.5 pt-2 pb-0.5">
        <span className="text-[8px] font-black uppercase tracking-[0.18em] text-foreground/22 shrink-0 leading-none">
          {PERIOD_LABELS[period]}
        </span>
        <div className="flex-1 border-t border-foreground/[0.07]" />
      </div>
      {tasks.map(task => (
        <TaskCard
          key={task.id}
          task={task}
          onUpdate={changes => onTaskUpdate(task.id, changes)}
          onDelete={() => onTaskDelete(task.id)}
        />
      ))}
    </div>
  );
}

export function DayColumn({
  dayIndex, dayName, date, isToday,
  tasks, onTaskUpdate, onTaskAdd, onTaskDelete,
}: DayColumnProps) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("");

  // All tasks mixed together, grouped by time period, sorted chronologically
  const grouped = groupAndSort(tasks);

  async function submitNew() {
    if (!newTitle.trim()) return;
    await onTaskAdd({
      title: newTitle.trim(),
      scheduledTime: newTime.trim() || null,
      description: null,
      category: null,
      fixedHabitType: null,
      repeatFreq: null,
      goalValue: null,
    });
    setNewTitle("");
    setNewTime("");
    setAdding(false);
  }

  return (
    <div className={cn(
      "flex flex-col w-[85vw] shrink-0 snap-start",
      "md:w-auto md:flex-1 md:shrink",
      "border-r border-border/15 last:border-r-0",
      isToday && "bg-primary/[0.055]"
    )}>
      {/* Day header */}
      <div className={cn(
        "px-2.5 py-3 border-b border-border/15 shrink-0",
        isToday && "border-t-2 border-t-primary/60"
      )}>
        <div className="flex flex-col items-start gap-1">
          <span className={cn(
            "text-[9px] font-black uppercase tracking-[0.18em] leading-none",
            isToday ? "text-primary" : "text-foreground/35"
          )}>
            {dayName}
          </span>
          {isToday ? (
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center -ml-1">
              <span className="text-base font-black leading-none tabular-nums text-primary-foreground">
                {format(date, "d")}
              </span>
            </div>
          ) : (
            <span className="text-xl font-black leading-none tabular-nums text-foreground/30">
              {format(date, "d")}
            </span>
          )}
        </div>
      </div>

      {/* Tasks by period — all tasks sorted chronologically */}
      <div className="px-2.5 flex-1 pb-1">
        {PERIOD_ORDER.map(period => (
          <PeriodSection
            key={period}
            period={period}
            tasks={grouped[period]}
            onTaskUpdate={onTaskUpdate}
            onTaskDelete={onTaskDelete}
          />
        ))}
      </div>

      {/* Add task */}
      <div className="px-2.5 pb-3 pt-1 shrink-0">
        {adding ? (
          <div className="space-y-1.5">
            <input
              autoFocus
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="tarefa..."
              style={{ fontSize: "16px" }}
              className="w-full text-sm font-medium bg-transparent outline-none border-b border-foreground/20 pb-px placeholder:text-foreground/20"
              onKeyDown={e => {
                if (e.key === "Enter") submitNew();
                if (e.key === "Escape") setAdding(false);
              }}
            />
            <div className="flex items-center gap-2">
              <input
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
                placeholder="--:--"
                style={{ fontSize: "16px" }}
                className="w-10 text-xs font-mono bg-transparent outline-none border-b border-foreground/15 pb-px tabular-nums placeholder:text-foreground/15"
              />
              <button
                onClick={submitNew}
                disabled={!newTitle.trim()}
                className="text-xs font-bold text-foreground/50 hover:text-foreground/80 disabled:opacity-30 transition-colors py-1 touch-manipulation"
              >
                add
              </button>
              <button
                onClick={() => { setAdding(false); setNewTitle(""); setNewTime(""); }}
                className="text-xs font-bold text-foreground/25 hover:text-foreground/50 transition-colors py-1 touch-manipulation"
              >
                esc
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="text-[10px] font-black uppercase tracking-widest text-foreground/22 hover:text-foreground/45 transition-colors w-full text-left py-1 touch-manipulation"
          >
            + adicionar
          </button>
        )}
      </div>
    </div>
  );
}

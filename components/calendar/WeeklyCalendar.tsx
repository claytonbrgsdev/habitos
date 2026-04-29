"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { format, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DAY_NAMES } from "@/lib/types";
import { DayColumn } from "./DayColumn";
import { DailyView } from "./DailyView";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Task {
  id: string;
  dayIndex: number;
  title: string;
  description?: string | null;
  scheduledTime?: string | null;
  category?: string | null;
  isFixed: boolean;
  fixedHabitType?: string | null;
  repeatFreq?: string | null;
  goalValue?: string | null;
  completed: boolean;
  sortOrder: number;
}

interface Schedule {
  id: string;
  weekStart: string;
  tasks: Task[];
}

interface WeeklyCalendarProps {
  initialSchedule: Schedule | null;
  weekStart: string;
  onWeekChange: (newWeekStart: string) => void;
}

function getWeekDates(weekStart: string): Date[] {
  const base = new Date(weekStart + "T12:00:00");
  return Array.from({ length: 7 }, (_, i) => addDays(base, i));
}

function addWeeks(weekStart: string, n: number): string {
  const d = new Date(weekStart + "T12:00:00");
  d.setDate(d.getDate() + n * 7);
  return format(d, "yyyy-MM-dd");
}

type ViewMode = "week" | "day";

// ─── Inline time input for weekly defaults ────────────────────────────────────
function WeeklyTimeInput({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => { setDraft(value); }, [value]);

  function commit() {
    if (draft !== value) onSave(draft);
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/30">{label}</span>
      <input
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        placeholder="--:--"
        style={{ fontSize: "16px" }}
        className="w-11 tabular-nums font-mono bg-transparent outline-none border-b border-foreground/20 focus:border-foreground/40 pb-px text-center placeholder:text-foreground/20 text-foreground/60 touch-manipulation text-xs"
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function WeeklyCalendar({ initialSchedule, weekStart, onWeekChange }: WeeklyCalendarProps) {
  const [schedule, setSchedule] = useState<Schedule | null>(initialSchedule);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const weekDates = getWeekDates(weekStart);
  const weekLabel = `${format(weekDates[0], "d MMM", { locale: ptBR })} – ${format(weekDates[6], "d MMM yyyy", { locale: ptBR })}`;

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayDayIndex = weekDates.findIndex(d => format(d, "yyyy-MM-dd") === todayStr);
  const initialDayIndex = todayDayIndex >= 0 ? todayDayIndex : 0;

  // Derive weekly defaults from day 0's fixed tasks
  const wakeDefault = schedule?.tasks.find(t => t.dayIndex === 0 && t.fixedHabitType === "WAKE_UP")?.scheduledTime ?? "";
  const sleepDefault = schedule?.tasks.find(t => t.dayIndex === 0 && t.fixedHabitType === "BEDTIME")?.scheduledTime ?? "";

  const getTasksForDay = (dayIndex: number) =>
    (schedule?.tasks ?? []).filter((t) => t.dayIndex === dayIndex);

  // Auto-scroll to today's column on mount
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (todayDayIndex >= 0 && container.scrollWidth > container.clientWidth) {
      const colWidth = container.scrollWidth / 7;
      container.scrollLeft = colWidth * todayDayIndex;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshSchedule = useCallback(async (wStart: string) => {
    setLoading(true);
    const res = await fetch(`/api/semanas?weekStart=${wStart}`);
    const data = await res.json();
    if (data.schedules?.[0]) {
      setSchedule(data.schedules[0]);
    } else {
      const createRes = await fetch("/api/semanas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: wStart }),
      });
      const createData = await createRes.json();
      setSchedule(createData.schedule ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!schedule) {
      refreshSchedule(weekStart);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleWeekChange(n: number) {
    const newWeek = addWeeks(weekStart, n);
    onWeekChange(newWeek);
    await refreshSchedule(newWeek);
  }

  async function handleTaskUpdate(taskId: string, changes: Partial<Task>) {
    const res = await fetch(`/api/tarefas/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await res.json();
    if (data.task) {
      setSchedule((prev) =>
        prev
          ? { ...prev, tasks: prev.tasks.map((t) => (t.id === data.task.id ? { ...t, ...data.task } : t)) }
          : prev
      );
    }
  }

  async function handleTaskAdd(dayIndex: number, taskData: Omit<Task, "id" | "isFixed" | "completed" | "sortOrder" | "dayIndex">) {
    if (!schedule) return;
    const res = await fetch("/api/tarefas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleId: schedule.id, dayIndex, ...taskData }),
    });
    const data = await res.json();
    if (data.task) {
      setSchedule((prev) =>
        prev ? { ...prev, tasks: [...prev.tasks, data.task] } : prev
      );
    }
  }

  async function handleTaskDelete(taskId: string) {
    await fetch(`/api/tarefas/${taskId}`, { method: "DELETE" });
    setSchedule((prev) =>
      prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) } : prev
    );
  }

  // Bulk-update all WAKE_UP or BEDTIME tasks for the week
  async function updateWeeklyTime(type: "wakeTime" | "sleepTime", value: string) {
    if (!schedule) return;
    const res = await fetch(`/api/semanas/${schedule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [type]: value || null }),
    });
    const data = await res.json();
    if (data.schedule) setSchedule(data.schedule);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Week navigation + view toggle */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/20 shrink-0">
        <button
          onClick={() => handleWeekChange(-1)}
          className="text-muted-foreground/40 hover:text-muted-foreground transition-colors p-2 -m-2 touch-manipulation"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-xs font-bold uppercase tracking-widest text-foreground/40 flex-1 text-center">
          {weekLabel}
        </span>
        <button
          onClick={() => handleWeekChange(1)}
          className="text-muted-foreground/40 hover:text-muted-foreground transition-colors p-2 -m-2 touch-manipulation"
        >
          <ChevronRight size={16} />
        </button>

        <div className="flex items-center gap-0.5 rounded-lg bg-muted/40 p-0.5 ml-2">
          <button
            onClick={() => setViewMode("week")}
            className={cn(
              "px-2.5 py-1 rounded-md text-[11px] transition-colors touch-manipulation",
              viewMode === "week"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground/50 hover:text-muted-foreground"
            )}
          >
            semana
          </button>
          <button
            onClick={() => setViewMode("day")}
            className={cn(
              "px-2.5 py-1 rounded-md text-[11px] transition-colors touch-manipulation",
              viewMode === "day"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground/50 hover:text-muted-foreground"
            )}
          >
            dia
          </button>
        </div>
      </div>

      {/* Weekly sleep/wake defaults bar — week view only */}
      {viewMode === "week" && schedule && (
        <div className="flex items-center gap-4 px-5 py-2 border-b border-border/15 shrink-0">
          <span className="text-[10px] font-black uppercase tracking-widest text-foreground/30 shrink-0">
            toda a semana
          </span>
          <WeeklyTimeInput
            label="acordar"
            value={wakeDefault}
            onSave={v => updateWeeklyTime("wakeTime", v)}
          />
          <span className="text-foreground/15 text-xs font-bold">·</span>
          <WeeklyTimeInput
            label="dormir"
            value={sleepDefault}
            onSave={v => updateWeeklyTime("sleepTime", v)}
          />
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center p-4 text-xs text-muted-foreground/40 shrink-0">
          carregando...
        </div>
      )}

      {/* Content */}
      {viewMode === "day" ? (
        <DailyView
          weekDates={weekDates}
          schedule={schedule}
          initialDayIndex={initialDayIndex}
          onTaskUpdate={handleTaskUpdate}
          onTaskAdd={handleTaskAdd}
          onTaskDelete={handleTaskDelete}
        />
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-hidden md:overflow-y-auto min-h-0">
          <div
            ref={scrollContainerRef}
            className="flex min-h-full snap-x snap-mandatory md:snap-none"
          >
            {weekDates.map((date, dayIndex) => {
              const isToday = format(date, "yyyy-MM-dd") === todayStr;
              return (
                <DayColumn
                  key={dayIndex}
                  dayIndex={dayIndex}
                  dayName={DAY_NAMES[dayIndex]}
                  date={date}
                  isToday={isToday}
                  tasks={getTasksForDay(dayIndex)}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskAdd={(data) => handleTaskAdd(dayIndex, data)}
                  onTaskDelete={handleTaskDelete}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

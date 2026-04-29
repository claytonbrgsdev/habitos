"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Task } from "./WeeklyCalendar";
import { FIXED_HABIT_LABELS, FixedHabitType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { groupAndSort, PERIOD_ORDER, PERIOD_LABELS, Period } from "@/lib/periods";

const SLEEP_TYPES = new Set(["WAKE_UP", "BEDTIME"]);
const MIN_APPLICATIONS = 3;

interface JobApplication {
  id: string;
  company: string;
  role: string;
  url: string | null;
  notes: string | null;
  status: string;
}

interface DailyViewProps {
  weekDates: Date[];
  schedule: { id: string; weekStart: string; tasks: Task[] } | null;
  initialDayIndex: number;
  onTaskUpdate: (taskId: string, changes: Partial<Task>) => Promise<void>;
  onTaskAdd: (dayIndex: number, taskData: Omit<Task, "id" | "isFixed" | "completed" | "sortOrder" | "dayIndex">) => Promise<void>;
  onTaskDelete: (taskId: string) => Promise<void>;
}

// ─── Job application card (JOB_APPLY fixed task) ─────────────────────────────
function JobApplyCard({
  task,
  scheduleId,
  dayIndex,
  onUpdate,
}: {
  task: Task;
  scheduleId: string;
  dayIndex: number;
  onUpdate: (changes: Partial<Task>) => Promise<void>;
}) {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ company: "", role: "", url: "", notes: "" });
  const [loading, setLoading] = useState(false);

  const fetchApps = useCallback(async () => {
    const res = await fetch(`/api/vagas?scheduleId=${scheduleId}&dayIndex=${dayIndex}`);
    const data = await res.json();
    if (data.applications) setApplications(data.applications);
  }, [scheduleId, dayIndex]);

  useEffect(() => { fetchApps(); }, [fetchApps]);

  async function submitApp() {
    if (!draft.company.trim() || !draft.role.trim()) return;
    setLoading(true);
    const res = await fetch("/api/vagas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduleId,
        dayIndex,
        company: draft.company.trim(),
        role: draft.role.trim(),
        url: draft.url.trim() || null,
        notes: draft.notes.trim() || null,
      }),
    });
    const data = await res.json();
    if (data.application) {
      setApplications(prev => [...prev, data.application]);
      setDraft({ company: "", role: "", url: "", notes: "" });
      setAdding(false);
    }
    setLoading(false);
  }

  async function deleteApp(id: string) {
    await fetch(`/api/vagas/${id}`, { method: "DELETE" });
    setApplications(prev => prev.filter(a => a.id !== id));
  }

  const count = applications.length;
  const canComplete = count >= MIN_APPLICATIONS;

  return (
    <div className={cn(
      "rounded-xl border border-border/25 bg-card px-4 py-3.5 transition-opacity",
      task.completed && "opacity-40"
    )}>
      <div className="flex items-start gap-3">
        <button
          onClick={() => canComplete && onUpdate({ completed: !task.completed })}
          title={canComplete ? undefined : `Registre ${MIN_APPLICATIONS} vagas para concluir`}
          className="mt-[3px] shrink-0 flex items-center justify-center p-3 -m-3 touch-manipulation"
        >
          <span className={cn(
            "block w-[8px] h-[8px] rounded-full border-[1.5px] transition-all",
            task.completed
              ? "bg-foreground/60 border-foreground/60"
              : canComplete
                ? "border-foreground/30 hover:border-foreground"
                : "border-foreground/15"
          )} />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <p className={cn(
              "text-sm font-bold leading-snug flex-1",
              task.completed ? "line-through text-foreground/40" : "text-foreground/85"
            )}>
              Aplicar para vagas
            </p>
            <span className={cn(
              "text-xs tabular-nums font-mono shrink-0 font-bold",
              canComplete ? "text-foreground/60" : "text-foreground/30"
            )}>
              {count}/{MIN_APPLICATIONS}
            </span>
          </div>

          {/* Applications list */}
          {applications.length > 0 && (
            <div className="mt-3 space-y-2">
              {applications.map(app => (
                <div key={app.id} className="flex items-start gap-2">
                  <span className="text-foreground/25 text-xs mt-0.5 shrink-0">–</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground/70">{app.company}</p>
                    <p className="text-xs text-foreground/40">{app.role}</p>
                    {app.url && (
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-mono text-foreground/35 underline underline-offset-2 break-all hover:text-foreground/60 block mt-0.5"
                      >
                        {app.url}
                      </a>
                    )}
                    {app.notes && (
                      <p className="text-[10px] text-foreground/30 mt-0.5 leading-relaxed">{app.notes}</p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteApp(app.id)}
                    className="text-xs text-foreground/20 hover:text-foreground/50 transition-colors touch-manipulation shrink-0 mt-0.5"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add form */}
          {adding ? (
            <div className="mt-3 space-y-2 border-t border-foreground/10 pt-3">
              <input
                autoFocus
                value={draft.company}
                onChange={e => setDraft(d => ({ ...d, company: e.target.value }))}
                placeholder="Empresa*"
                style={{ fontSize: "16px" }}
                className="w-full text-sm bg-foreground/5 rounded-lg px-2 py-1.5 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25"
                onKeyDown={e => { if (e.key === "Escape") setAdding(false); }}
              />
              <input
                value={draft.role}
                onChange={e => setDraft(d => ({ ...d, role: e.target.value }))}
                placeholder="Cargo*"
                style={{ fontSize: "16px" }}
                className="w-full text-sm bg-foreground/5 rounded-lg px-2 py-1.5 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25"
              />
              <input
                value={draft.url}
                onChange={e => setDraft(d => ({ ...d, url: e.target.value }))}
                placeholder="Link para acompanhar (opcional)"
                style={{ fontSize: "16px" }}
                className="w-full text-xs font-mono bg-foreground/5 rounded-lg px-2 py-1.5 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25 text-foreground/60"
              />
              <textarea
                value={draft.notes}
                onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))}
                placeholder="Notas (opcional)"
                rows={2}
                style={{ fontSize: "16px" }}
                className="w-full text-xs bg-foreground/5 rounded-lg px-2 py-1.5 outline-none resize-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25 text-foreground/60"
              />
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={submitApp}
                  disabled={loading || !draft.company.trim() || !draft.role.trim()}
                  className="text-xs font-bold text-foreground/60 hover:text-foreground/80 disabled:opacity-30 transition-colors touch-manipulation"
                >
                  {loading ? "salvando..." : "adicionar vaga"}
                </button>
                <button
                  onClick={() => { setAdding(false); setDraft({ company: "", role: "", url: "", notes: "" }); }}
                  className="text-xs text-foreground/30 hover:text-foreground/60 transition-colors touch-manipulation"
                >
                  cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="mt-2 text-xs font-bold text-foreground/30 hover:text-foreground/60 transition-colors touch-manipulation"
            >
              + registrar vaga
            </button>
          )}

          {!canComplete && (
            <p className="text-[10px] text-foreground/25 mt-2">
              {MIN_APPLICATIONS - count} vaga{MIN_APPLICATIONS - count !== 1 ? "s" : ""} restante{MIN_APPLICATIONS - count !== 1 ? "s" : ""} para concluir
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Registration field (meta/acordei/dormi) ──────────────────────────────────
function TimeRegField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  function commit() { if (draft !== value) onChange(draft); }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-black uppercase tracking-widest text-foreground/35">{label}</span>
      <input
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        placeholder="--:--"
        style={{ fontSize: "16px" }}
        className="w-16 tabular-nums font-mono bg-foreground/5 rounded-lg px-2 py-1.5 outline-none border border-foreground/10 focus:border-foreground/30 text-center placeholder:text-foreground/20 text-foreground/70 font-semibold touch-manipulation text-sm"
      />
    </div>
  );
}

// ─── Unified task card (fixed + custom) ───────────────────────────────────────
function DayTaskCard({
  task,
  onUpdate,
}: {
  task: Task;
  onUpdate: (changes: Partial<Task>) => Promise<void>;
}) {
  const isSleepHabit = SLEEP_TYPES.has(task.fixedHabitType ?? "");
  const label = task.isFixed && task.fixedHabitType
    ? FIXED_HABIT_LABELS[task.fixedHabitType as FixedHabitType]
    : task.title;

  return (
    <div className={cn(
      "rounded-xl border border-border/25 bg-card px-4 py-3.5 transition-opacity",
      task.completed && "opacity-40"
    )}>
      <div className="flex items-start gap-3">
        <button
          onClick={() => onUpdate({ completed: !task.completed })}
          className="mt-[3px] shrink-0 flex items-center justify-center p-3 -m-3 touch-manipulation"
        >
          <span className={cn(
            "block w-[8px] h-[8px] rounded-full border-[1.5px] transition-all",
            task.completed
              ? "bg-foreground/60 border-foreground/60"
              : "border-foreground/30 hover:border-foreground"
          )} />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <p className={cn(
              "text-sm font-bold leading-snug flex-1",
              task.completed ? "line-through text-foreground/40" : "text-foreground/85"
            )}>
              {label}
            </p>
            {/* Show time for non-sleep fixed habits and custom tasks */}
            {!isSleepHabit && task.scheduledTime && (
              <span className="text-xs text-foreground/40 tabular-nums font-mono shrink-0">
                {task.scheduledTime}
              </span>
            )}
          </div>

          {/* Sleep/wake registration fields */}
          {isSleepHabit && (
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <TimeRegField
                label="meta"
                value={task.scheduledTime ?? ""}
                onChange={v => onUpdate({ scheduledTime: v || null })}
              />
              <TimeRegField
                label={task.fixedHabitType === "WAKE_UP" ? "acordei" : "dormi"}
                value={task.goalValue ?? ""}
                onChange={v => onUpdate({ goalValue: v || null })}
              />
            </div>
          )}

          {/* Description for custom tasks */}
          {!task.isFixed && task.description && (
            <p className="text-xs text-foreground/45 mt-1 leading-relaxed">{task.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Period section ───────────────────────────────────────────────────────────
function PeriodSection({
  period,
  tasks,
  scheduleId,
  onTaskUpdate,
}: {
  period: Period;
  tasks: Task[];
  scheduleId: string | null;
  onTaskUpdate: (taskId: string, changes: Partial<Task>) => Promise<void>;
}) {
  if (tasks.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] font-black uppercase tracking-widest text-foreground/35 shrink-0">
          {PERIOD_LABELS[period]}
        </span>
        <div className="flex-1 border-t border-foreground/10" />
      </div>
      <div className="space-y-2">
        {tasks.map(task => {
          if (task.fixedHabitType === "JOB_APPLY" && scheduleId) {
            return (
              <JobApplyCard
                key={task.id}
                task={task}
                scheduleId={scheduleId}
                dayIndex={task.dayIndex}
                onUpdate={changes => onTaskUpdate(task.id, changes)}
              />
            );
          }
          return (
            <DayTaskCard
              key={task.id}
              task={task}
              onUpdate={changes => onTaskUpdate(task.id, changes)}
            />
          );
        })}
      </div>
    </section>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function DailyView({
  weekDates,
  schedule,
  initialDayIndex,
  onTaskUpdate,
  onTaskAdd,
}: DailyViewProps) {
  const [dayIndex, setDayIndex] = useState(initialDayIndex);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("");

  const date = weekDates[dayIndex];
  const dayLabel = format(date, "EEEE, d 'de' MMMM", { locale: ptBR });

  const allTasks = schedule?.tasks.filter(t => t.dayIndex === dayIndex) ?? [];
  const grouped = groupAndSort(allTasks);

  async function submitNew() {
    if (!newTitle.trim()) return;
    await onTaskAdd(dayIndex, {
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
    <div className="flex flex-col h-full">
      {/* Day navigation */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/20 shrink-0">
        <button
          onClick={() => setDayIndex(i => Math.max(0, i - 1))}
          disabled={dayIndex === 0}
          className="text-foreground/30 hover:text-foreground disabled:opacity-20 transition-colors p-2 -m-2 touch-manipulation"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-black uppercase tracking-widest text-foreground/50 capitalize">
          {dayLabel}
        </span>
        <button
          onClick={() => setDayIndex(i => Math.min(6, i + 1))}
          disabled={dayIndex === 6}
          className="text-foreground/30 hover:text-foreground disabled:opacity-20 transition-colors p-2 -m-2 touch-manipulation"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-5 space-y-6 max-w-lg mx-auto">

          {/* All tasks grouped by period and sorted chronologically */}
          {PERIOD_ORDER.map(period => (
            <PeriodSection
              key={period}
              period={period}
              tasks={grouped[period]}
              scheduleId={schedule?.id ?? null}
              onTaskUpdate={onTaskUpdate}
            />
          ))}

          {/* Empty state */}
          {allTasks.length === 0 && (
            <p className="text-sm text-foreground/30 font-medium py-4">Nenhuma tarefa neste dia.</p>
          )}

          {/* Add task */}
          <div>
            {adding ? (
              <div className="rounded-xl border border-border/30 bg-card px-4 py-3.5 space-y-3">
                <input
                  autoFocus
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="nova tarefa..."
                  style={{ fontSize: "16px" }}
                  className="w-full text-sm font-medium bg-transparent outline-none placeholder:text-foreground/25"
                  onKeyDown={e => {
                    if (e.key === "Enter") submitNew();
                    if (e.key === "Escape") setAdding(false);
                  }}
                />
                <div className="flex items-center gap-3">
                  <input
                    value={newTime}
                    onChange={e => setNewTime(e.target.value)}
                    placeholder="--:--"
                    style={{ fontSize: "16px" }}
                    className="w-12 text-xs font-mono bg-transparent outline-none border-b border-foreground/20 pb-px tabular-nums placeholder:text-foreground/20"
                  />
                  <button
                    onClick={submitNew}
                    disabled={!newTitle.trim()}
                    className="text-xs font-bold text-foreground/50 hover:text-foreground/80 disabled:opacity-30 transition-colors touch-manipulation"
                  >
                    adicionar
                  </button>
                  <button
                    onClick={() => { setAdding(false); setNewTitle(""); setNewTime(""); }}
                    className="text-xs font-bold text-foreground/30 hover:text-foreground/60 transition-colors touch-manipulation"
                  >
                    cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="text-sm font-bold text-foreground/25 hover:text-foreground/50 transition-colors py-1 touch-manipulation"
              >
                + adicionar tarefa
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

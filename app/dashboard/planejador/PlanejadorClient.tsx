"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface GoalProgress {
  id: string;
  weekStart: string;
  patientNotes?: string | null;
  therapistNotes?: string | null;
  adjustment?: string | null;
}

interface Goal {
  id: string;
  title: string;
  description?: string | null;
  idealState?: string | null;
  status: string;
  progress: GoalProgress[];
}

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Em andamento",
  PAUSED: "Pausado",
  ACHIEVED: "Alcançado",
  ARCHIVED: "Arquivado",
};
const STATUS_ORDER = ["ACTIVE", "PAUSED", "ACHIEVED", "ARCHIVED"];

function statusDotClass(status: string) {
  switch (status) {
    case "ACTIVE": return "bg-foreground";
    case "PAUSED": return "border-2 border-foreground/50 bg-transparent";
    case "ACHIEVED": return "bg-foreground/50";
    default: return "bg-foreground/15";
  }
}

// ─── Status dot ───────────────────────────────────────────────────────────────
function StatusDot({ status, onChange }: { status: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={e => { e.stopPropagation(); setOpen(v => !v); }}
        className={cn("w-2.5 h-2.5 rounded-full transition-all mt-[3px] touch-manipulation", statusDotClass(status))}
        title={STATUS_LABEL[status]}
      />
      {open && (
        <div className="absolute left-0 top-5 z-20 bg-background border border-border rounded-xl shadow-lg p-1.5 min-w-[160px] space-y-0.5">
          {STATUS_ORDER.map(s => (
            <button
              key={s}
              onClick={() => { onChange(s); setOpen(false); }}
              className={cn(
                "flex items-center gap-2.5 w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors",
                s === status ? "text-foreground bg-foreground/5" : "text-foreground/50 hover:bg-foreground/5 hover:text-foreground"
              )}
            >
              <span className={cn("w-2 h-2 rounded-full shrink-0", statusDotClass(s))} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Auto-save textarea ───────────────────────────────────────────────────────
function AutoSaveTextarea({
  value: init,
  onSave,
  placeholder,
  rows = 3,
}: {
  value: string;
  onSave: (v: string) => Promise<void>;
  placeholder?: string;
  rows?: number;
}) {
  const [value, setValue] = useState(init);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const savedRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => { setValue(init); }, [init]);

  function handleChange(v: string) {
    setValue(v);
    clearTimeout(saveRef.current);
    setSaved(false);
    saveRef.current = setTimeout(async () => {
      setSaving(true);
      await onSave(v);
      setSaving(false);
      setSaved(true);
      clearTimeout(savedRef.current);
      savedRef.current = setTimeout(() => setSaved(false), 2000);
    }, 900);
  }

  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={e => handleChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        style={{ fontSize: "16px" }}
        className="w-full text-sm bg-transparent resize-none outline-none leading-relaxed placeholder:text-foreground/25 text-foreground/75"
      />
      <div className="absolute right-0 bottom-0 text-[9px] font-black uppercase tracking-widest text-foreground/25 h-4">
        {saving && "salvando"}
        {saved && !saving && "salvo"}
      </div>
    </div>
  );
}

// ─── Goal card ────────────────────────────────────────────────────────────────
function GoalPlannerCard({
  goal, weekStart, onStatusChange, onSaveProgress,
}: {
  goal: Goal;
  weekStart: string;
  onStatusChange: (goalId: string, status: string) => Promise<void>;
  onSaveProgress: (goalId: string, therapistNotes: string, adjustment: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);

  const thisWeek = goal.progress.find(p => p.weekStart === weekStart);
  const history = goal.progress.filter(p => p.weekStart !== weekStart).slice(0, 8);

  const [therapistNotes, setTherapistNotes] = useState(thisWeek?.therapistNotes ?? "");
  const [adjustment, setAdjustment] = useState(thisWeek?.adjustment ?? "");

  useEffect(() => {
    setTherapistNotes(thisWeek?.therapistNotes ?? "");
    setAdjustment(thisWeek?.adjustment ?? "");
  }, [thisWeek]);

  return (
    <div className={cn(
      "border-b border-border/30 transition-opacity",
      goal.status === "ARCHIVED" && "opacity-25"
    )}>
      {/* Header */}
      <div
        className="flex items-start gap-3 py-5 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <StatusDot status={goal.status} onChange={s => onStatusChange(goal.id, s)} />
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold leading-snug">{goal.title}</p>
          {goal.description && (
            <p className="text-sm text-foreground/50 mt-0.5 leading-snug">{goal.description}</p>
          )}
          {thisWeek?.patientNotes && !expanded && (
            <p className="text-xs text-foreground/35 mt-1.5 italic truncate">
              {thisWeek.patientNotes}
            </p>
          )}
        </div>
        <span className={cn(
          "text-foreground/25 text-sm mt-0.5 shrink-0 transition-transform duration-200 font-bold",
          expanded && "rotate-90"
        )}>›</span>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="ml-[22px] pb-7 space-y-6">

          {/* Patient section */}
          <div className="rounded-xl bg-foreground/[0.03] p-4 space-y-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Espaço do paciente</p>

            {goal.idealState && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-1.5">Estado ideal</p>
                <p className="text-sm italic text-foreground/55 leading-relaxed">{goal.idealState}</p>
              </div>
            )}

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-1.5">Nota desta semana</p>
              {thisWeek?.patientNotes ? (
                <p className="text-sm text-foreground/65 leading-relaxed">{thisWeek.patientNotes}</p>
              ) : (
                <p className="text-xs text-foreground/30 italic">Nenhuma nota ainda esta semana.</p>
              )}
            </div>
          </div>

          {/* Therapist section */}
          <div className="space-y-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Sua observação</p>

            <div className="pl-4 border-l-2 border-foreground/10 space-y-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-2">Observação clínica</p>
                <AutoSaveTextarea
                  value={therapistNotes}
                  onSave={async v => {
                    setTherapistNotes(v);
                    await onSaveProgress(goal.id, v, adjustment);
                  }}
                  placeholder="Suas observações sobre esta semana..."
                  rows={3}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-2">Ajuste planejado</p>
                <AutoSaveTextarea
                  value={adjustment}
                  onSave={async v => {
                    setAdjustment(v);
                    await onSaveProgress(goal.id, therapistNotes, v);
                  }}
                  placeholder="O que ajustar na próxima semana?..."
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="space-y-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-foreground/25">Histórico</p>
              {history.map(p => (
                <div key={p.id} className="flex gap-3 text-xs">
                  <span className="text-foreground/30 shrink-0 tabular-nums font-mono mt-0.5">{p.weekStart}</span>
                  <div className="space-y-1.5 min-w-0">
                    {p.patientNotes && <p className="text-foreground/55 leading-relaxed">{p.patientNotes}</p>}
                    {p.therapistNotes && <p className="text-foreground/40 italic leading-relaxed">{p.therapistNotes}</p>}
                    {p.adjustment && <p className="text-foreground/30 leading-relaxed">→ {p.adjustment}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function PlanejadorClient({ goals: initialGoals, weekStart }: { goals: Goal[]; weekStart: string }) {
  const [goals, setGoals] = useState<Goal[]>(initialGoals);

  async function handleStatusChange(goalId: string, status: string) {
    const res = await fetch(`/api/metas/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.goal) setGoals(prev => prev.map(g => g.id === data.goal.id ? { ...g, ...data.goal } : g));
  }

  async function handleSaveProgress(goalId: string, therapistNotes: string, adjustment: string) {
    const res = await fetch("/api/progresso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId, weekStart, therapistNotes, adjustment }),
    });
    const data = await res.json();
    if (data.progress) {
      setGoals(prev => prev.map(g => {
        if (g.id !== goalId) return g;
        return {
          ...g,
          progress: [data.progress, ...g.progress.filter(p => p.weekStart !== data.progress.weekStart)].slice(0, 8),
        };
      }));
    }
  }

  const active = goals.filter(g => g.status !== "ARCHIVED");
  const archived = goals.filter(g => g.status === "ARCHIVED");

  return (
    <div>
      {active.length === 0 && (
        <p className="text-sm text-foreground/35 font-medium italic py-8">Nenhuma meta ativa no momento.</p>
      )}
      {active.map(g => (
        <GoalPlannerCard
          key={g.id}
          goal={g}
          weekStart={weekStart}
          onStatusChange={handleStatusChange}
          onSaveProgress={handleSaveProgress}
        />
      ))}
      {archived.length > 0 && (
        <div className="mt-10">
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/25 mb-3">Arquivadas</p>
          {archived.map(g => (
            <GoalPlannerCard
              key={g.id}
              goal={g}
              weekStart={weekStart}
              onStatusChange={handleStatusChange}
              onSaveProgress={handleSaveProgress}
            />
          ))}
        </div>
      )}
    </div>
  );
}

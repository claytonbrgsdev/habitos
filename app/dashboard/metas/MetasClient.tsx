"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface GoalProgress {
  id: string;
  weekStart: string;
  patientNotes?: string | null;
  therapistNotes?: string | null;
}

interface Goal {
  id: string;
  title: string;
  description?: string | null;
  idealState?: string | null;
  status: string;
  progress: GoalProgress[];
}

function getCurrentWeekStart() {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return monday.toISOString().split("T")[0];
}

// ─── Monochrome status ────────────────────────────────────────────────────────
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

// ─── Inline editable text ─────────────────────────────────────────────────────
function InlineText({
  value,
  onChange,
  placeholder,
  multiline = false,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => { setDraft(value); }, [value]);

  function commit() {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== value.trim()) onChange(trimmed);
  }

  const base = cn("w-full bg-transparent outline-none leading-relaxed", className);

  if (editing) {
    if (multiline) {
      return (
        <textarea
          autoFocus
          value={draft}
          rows={3}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === "Escape") { setDraft(value); setEditing(false); } }}
          className={cn(base, "resize-none border-b border-foreground/20 pb-1")}
          style={{ fontSize: "16px" }}
        />
      );
    }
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
        className={cn(base, "border-b border-foreground/20 pb-0.5")}
        style={{ fontSize: "16px" }}
      />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={e => { e.stopPropagation(); setEditing(true); }}
      onKeyDown={e => { if (e.key === "Enter") { e.stopPropagation(); setEditing(true); } }}
      className={cn("cursor-text block", !value && "text-foreground/30 italic", className)}
    >
      {value || placeholder}
    </span>
  );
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
    <div ref={ref} className="relative shrink-0 mt-[5px]">
      <button
        onClick={e => { e.stopPropagation(); setOpen(v => !v); }}
        className={cn("w-2.5 h-2.5 rounded-full transition-all touch-manipulation", statusDotClass(status))}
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

// ─── Quick capture ────────────────────────────────────────────────────────────
function QuickCapture({ onCreate }: { onCreate: (title: string) => Promise<void> }) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    const t = value.trim();
    if (!t) return;
    setLoading(true);
    await onCreate(t);
    setValue("");
    setLoading(false);
  }

  return (
    <div className="relative group">
      <input
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") submit(); }}
        disabled={loading}
        placeholder="O que você quer para você?..."
        style={{ fontSize: "16px" }}
        className={cn(
          "w-full bg-transparent font-medium outline-none pb-3",
          "border-b-2 border-foreground/15 focus:border-foreground/40 transition-colors",
          "placeholder:text-foreground/25",
          loading && "opacity-40"
        )}
      />
      {value.trim() && (
        <span className="absolute right-0 bottom-3 text-[10px] font-black uppercase tracking-widest text-foreground/30 select-none">
          Enter ↵
        </span>
      )}
    </div>
  );
}

// ─── Goal item ────────────────────────────────────────────────────────────────
function GoalItem({
  goal, weekStart, onUpdate, onDelete, onProgressSave,
}: {
  goal: Goal;
  weekStart: string;
  onUpdate: (id: string, changes: Partial<Goal>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onProgressSave: (goalId: string, notes: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const thisWeek = goal.progress.find(p => p.weekStart === weekStart);
  const [weekNote, setWeekNote] = useState(thisWeek?.patientNotes ?? "");
  const [saving, setSaving] = useState(false);
  const saveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function handleNoteChange(v: string) {
    setWeekNote(v);
    clearTimeout(saveRef.current);
    saveRef.current = setTimeout(async () => {
      setSaving(true);
      await onProgressSave(goal.id, v);
      setSaving(false);
    }, 900);
  }

  const pastProgress = goal.progress.filter(p => p.weekStart !== weekStart).slice(0, 5);

  return (
    <div
      className={cn(
        "py-5 border-b border-border/30 transition-opacity",
        goal.status === "ARCHIVED" && "opacity-30"
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); if (!expanded) setConfirmDelete(false); }}
    >
      {/* Header */}
      <div
        className="flex items-start gap-3 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <StatusDot status={goal.status} onChange={s => onUpdate(goal.id, { status: s })} />

        <div className="flex-1 min-w-0">
          <InlineText
            value={goal.title}
            onChange={v => onUpdate(goal.id, { title: v })}
            placeholder="Sem título"
            className="text-base font-bold leading-snug"
          />
          {!expanded && goal.description && (
            <p className="text-sm text-foreground/50 mt-0.5 truncate">{goal.description}</p>
          )}
          {!expanded && weekNote && (
            <p className="text-xs text-foreground/35 mt-1 truncate italic">esta semana: {weekNote}</p>
          )}
        </div>

        <span className={cn(
          "text-foreground/25 text-sm mt-0.5 shrink-0 transition-transform duration-200 select-none font-bold",
          expanded && "rotate-90"
        )}>›</span>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="ml-[22px] mt-5 space-y-6">

          <div>
            <InlineText
              value={goal.description ?? ""}
              onChange={v => onUpdate(goal.id, { description: v })}
              placeholder="Adicionar descrição..."
              multiline
              className="text-sm text-foreground/60 leading-relaxed"
            />
          </div>

          <div className="pl-4 border-l-2 border-foreground/10">
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35 mb-2">Estado ideal</p>
            <InlineText
              value={goal.idealState ?? ""}
              onChange={v => onUpdate(goal.id, { idealState: v })}
              placeholder="Como seria esse objetivo realizado, da forma mais ideal possível?..."
              multiline
              className="text-sm italic text-foreground/55 leading-relaxed"
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Esta semana</p>
              {saving && <span className="text-[9px] font-black uppercase tracking-widest text-foreground/25">salvando</span>}
            </div>
            <textarea
              value={weekNote}
              onChange={e => handleNoteChange(e.target.value)}
              placeholder="Como foi essa semana em relação a esta meta?..."
              rows={2}
              style={{ fontSize: "16px" }}
              className="w-full text-sm text-foreground/80 bg-transparent resize-none outline-none leading-relaxed placeholder:text-foreground/25"
            />
          </div>

          {pastProgress.length > 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-foreground/25">Histórico</p>
              {pastProgress.map(p => (
                <div key={p.id} className="flex gap-3 text-xs">
                  <span className="text-foreground/30 shrink-0 mt-0.5 tabular-nums font-mono">{p.weekStart}</span>
                  <div className="min-w-0 space-y-1">
                    {p.patientNotes && <p className="text-foreground/55 leading-relaxed">{p.patientNotes}</p>}
                    {p.therapistNotes && <p className="text-foreground/35 italic">{p.therapistNotes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-1">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className={cn(
                  "text-xs font-semibold transition-all duration-300",
                  hovered ? "text-foreground/30 hover:text-foreground/60" : "text-transparent pointer-events-none"
                )}
              >
                remover
              </button>
            ) : (
              <div className="flex items-center gap-3 text-xs font-semibold text-foreground/50">
                <span>tem certeza?</span>
                <button onClick={() => onDelete(goal.id)} className="hover:text-foreground/80 transition-colors">sim</button>
                <button onClick={() => setConfirmDelete(false)} className="hover:text-foreground/80 transition-colors">não</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function MetasClient({ initialGoals }: { initialGoals: Goal[] }) {
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const weekStart = getCurrentWeekStart();

  async function handleCreate(title: string) {
    const res = await fetch("/api/metas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const data = await res.json();
    if (data.goal) setGoals(prev => [{ ...data.goal, progress: [] }, ...prev]);
  }

  async function handleUpdate(goalId: string, changes: Partial<Goal>) {
    const res = await fetch(`/api/metas/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await res.json();
    if (data.goal) setGoals(prev => prev.map(g => g.id === data.goal.id ? { ...g, ...data.goal } : g));
  }

  async function handleDelete(goalId: string) {
    await fetch(`/api/metas/${goalId}`, { method: "DELETE" });
    setGoals(prev => prev.filter(g => g.id !== goalId));
  }

  async function handleProgressSave(goalId: string, patientNotes: string) {
    const res = await fetch("/api/progresso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId, weekStart, patientNotes }),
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
    <div className="space-y-8">
      <QuickCapture onCreate={handleCreate} />

      <div>
        {active.length === 0 && archived.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-foreground/35 font-medium leading-loose">
              Que tal começar com algo pequeno —<br />
              uma coisa que você quer sentir diferente na sua vida?
            </p>
          </div>
        ) : (
          active.map(g => (
            <GoalItem
              key={g.id}
              goal={g}
              weekStart={weekStart}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onProgressSave={handleProgressSave}
            />
          ))
        )}

        {archived.length > 0 && (
          <div className="mt-10">
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground/25 mb-3">Arquivadas</p>
            {archived.map(g => (
              <GoalItem
                key={g.id}
                goal={g}
                weekStart={weekStart}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onProgressSave={handleProgressSave}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

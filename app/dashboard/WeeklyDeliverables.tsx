"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";

interface WeekProgress {
  id: string;
  weekStart: string;
  patientNotes?: string | null;
  therapistNotes?: string | null;
  adjustment?: string | null;
}

export interface DeliverableGoal {
  id: string;
  title: string;
  status: string;
  weekProgress: WeekProgress | null;
}

function AutoTextarea({
  value: init,
  onSave,
  placeholder,
}: {
  value: string;
  onSave: (v: string) => Promise<void>;
  placeholder?: string;
}) {
  const [value, setValue] = useState(init);
  const [saving, setSaving] = useState(false);
  const ref = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function handleChange(v: string) {
    setValue(v);
    clearTimeout(ref.current);
    ref.current = setTimeout(async () => {
      setSaving(true);
      await onSave(v);
      setSaving(false);
    }, 800);
  }

  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={e => handleChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="w-full text-sm bg-transparent resize-none outline-none leading-relaxed placeholder:text-foreground/25 text-foreground/80"
        style={{ fontSize: "16px" }}
      />
      {saving && (
        <span className="absolute right-0 bottom-0 text-[10px] font-bold uppercase tracking-widest text-foreground/25">
          salvando
        </span>
      )}
    </div>
  );
}

// ─── Patient: weekly goal check-in ───────────────────────────────────────────
function PatientDeliverables({
  goals,
  weekStart,
}: {
  goals: DeliverableGoal[];
  weekStart: string;
}) {
  const active = goals.filter(g => g.status === "ACTIVE");
  if (active.length === 0) return null;

  async function saveNote(goalId: string, notes: string) {
    await fetch("/api/progresso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId, weekStart, patientNotes: notes }),
    });
  }

  return (
    <section className="space-y-0">
      <h2 className="text-[11px] font-black uppercase tracking-widest text-foreground/40 mb-4">
        Esta semana
      </h2>
      <div className="space-y-6">
        {active.map(g => (
          <div key={g.id} className="space-y-2">
            <p className="text-sm font-bold text-foreground leading-snug">{g.title}</p>
            <AutoTextarea
              value={g.weekProgress?.patientNotes ?? ""}
              onSave={notes => saveNote(g.id, notes)}
              placeholder="Como foi esta semana em relação a esta meta?..."
            />
            <div className="border-b border-border/20" />
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Therapist: goal + patient note + observation ────────────────────────────
function TherapistDeliverables({
  goals,
  weekStart,
}: {
  goals: DeliverableGoal[];
  weekStart: string;
}) {
  const active = goals.filter(g => g.status === "ACTIVE");
  if (active.length === 0) return null;

  async function saveObservation(goalId: string, therapistNotes: string) {
    await fetch("/api/progresso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId, weekStart, therapistNotes }),
    });
  }

  return (
    <section className="space-y-0">
      <h2 className="text-[11px] font-black uppercase tracking-widest text-foreground/40 mb-4">
        Entregáveis da semana
      </h2>
      <div className="space-y-6">
        {active.map(g => (
          <div key={g.id} className="space-y-3">
            <p className="text-sm font-bold text-foreground">{g.title}</p>
            {g.weekProgress?.patientNotes ? (
              <div className="pl-3 border-l-2 border-foreground/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-1">Paciente</p>
                <p className="text-sm text-foreground/60 leading-relaxed">{g.weekProgress.patientNotes}</p>
              </div>
            ) : (
              <div className="pl-3 border-l-2 border-foreground/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/25 mb-1">Paciente</p>
                <p className="text-xs text-foreground/30 italic">Nenhuma nota esta semana</p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 mb-1.5">Observação</p>
              <AutoTextarea
                value={g.weekProgress?.therapistNotes ?? ""}
                onSave={notes => saveObservation(g.id, notes)}
                placeholder="Observação clínica desta semana..."
              />
            </div>
            <div className="border-b border-border/20" />
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────
export function WeeklyDeliverables({
  goals,
  weekStart,
  role,
}: {
  goals: DeliverableGoal[];
  weekStart: string;
  role: string;
}) {
  if (role === "THERAPIST") {
    return <TherapistDeliverables goals={goals} weekStart={weekStart} />;
  }
  return <PatientDeliverables goals={goals} weekStart={weekStart} />;
}

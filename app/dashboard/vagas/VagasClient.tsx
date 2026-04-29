"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DAY_NAMES_FULL } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface Application {
  id: string;
  scheduleId: string;
  dayIndex: number;
  company: string;
  role: string;
  url: string | null;
  notes: string | null;
  status: string;
  weekStart: string;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  APPLIED: "Aplicado",
  INTERVIEW: "Entrevista",
  REJECTED: "Rejeitado",
  OFFER: "Oferta",
};

const STATUS_NEXT: Record<string, string> = {
  APPLIED: "INTERVIEW",
  INTERVIEW: "OFFER",
  OFFER: "OFFER",
  REJECTED: "REJECTED",
};

const STATUS_DOT: Record<string, string> = {
  APPLIED: "bg-foreground/40",
  INTERVIEW: "bg-foreground",
  REJECTED: "bg-foreground/15",
  OFFER: "bg-foreground",
};

function groupByWeek(applications: Application[]) {
  const map = new Map<string, Application[]>();
  for (const a of applications) {
    if (!map.has(a.weekStart)) map.set(a.weekStart, []);
    map.get(a.weekStart)!.push(a);
  }
  return map;
}

function weekLabel(weekStart: string) {
  const base = new Date(weekStart + "T12:00:00");
  const end = new Date(base);
  end.setDate(base.getDate() + 6);
  return `${format(base, "d", { locale: ptBR })} – ${format(end, "d 'de' MMMM yyyy", { locale: ptBR })}`;
}

function AppCard({ app, onUpdate, onDelete }: {
  app: Application;
  onUpdate: (id: string, changes: Partial<Application>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ company: app.company, role: app.role, url: app.url ?? "", notes: app.notes ?? "" });

  async function saveEdit() {
    await onUpdate(app.id, {
      company: draft.company.trim(),
      role: draft.role.trim(),
      url: draft.url.trim() || null,
      notes: draft.notes.trim() || null,
    });
    setEditing(false);
  }

  async function cycleStatus() {
    const next = STATUS_NEXT[app.status] ?? "APPLIED";
    if (next !== app.status) await onUpdate(app.id, { status: next });
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border/25 bg-card px-4 py-3.5 transition-opacity",
        app.status === "REJECTED" && "opacity-50"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={cycleStatus}
          title={STATUS_LABELS[app.status]}
          className="mt-[3px] shrink-0 p-2 -m-2 touch-manipulation"
        >
          <span className={cn("block w-[8px] h-[8px] rounded-full border-[1.5px] transition-all",
            app.status === "OFFER"
              ? "bg-foreground border-foreground"
              : app.status === "INTERVIEW"
                ? "bg-foreground/60 border-foreground/60"
                : app.status === "REJECTED"
                  ? "bg-foreground/15 border-foreground/15"
                  : "border-foreground/30"
          )} />
        </button>

        <div className="flex-1 min-w-0" onClick={() => !editing && setExpanded(v => !v)}>
          {editing ? (
            <div className="space-y-2" onClick={e => e.stopPropagation()}>
              <input
                value={draft.company}
                onChange={e => setDraft(d => ({ ...d, company: e.target.value }))}
                placeholder="Empresa"
                style={{ fontSize: "16px" }}
                className="w-full text-sm font-bold bg-transparent outline-none border-b border-foreground/20 pb-px"
              />
              <input
                value={draft.role}
                onChange={e => setDraft(d => ({ ...d, role: e.target.value }))}
                placeholder="Cargo"
                style={{ fontSize: "16px" }}
                className="w-full text-sm bg-transparent outline-none border-b border-foreground/20 pb-px text-foreground/70"
              />
              <input
                value={draft.url}
                onChange={e => setDraft(d => ({ ...d, url: e.target.value }))}
                placeholder="Link para acompanhar (opcional)"
                style={{ fontSize: "16px" }}
                className="w-full text-xs font-mono bg-transparent outline-none border-b border-foreground/15 pb-px text-foreground/50"
              />
              <textarea
                value={draft.notes}
                onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))}
                placeholder="Notas (opcional)"
                rows={2}
                style={{ fontSize: "16px" }}
                className="w-full text-xs bg-transparent outline-none resize-none text-foreground/50 border-b border-foreground/15"
              />
              <div className="flex gap-3 pt-1">
                <button
                  onClick={saveEdit}
                  className="text-xs font-bold text-foreground/60 hover:text-foreground transition-colors touch-manipulation"
                >
                  salvar
                </button>
                <button
                  onClick={() => { setEditing(false); setDraft({ company: app.company, role: app.role, url: app.url ?? "", notes: app.notes ?? "" }); }}
                  className="text-xs text-foreground/30 hover:text-foreground/60 transition-colors touch-manipulation"
                >
                  cancelar
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <p className="text-sm font-bold leading-snug text-foreground/85 flex-1">{app.company}</p>
                <span className={cn("text-[9px] font-black uppercase tracking-widest shrink-0", STATUS_DOT[app.status] ? "text-foreground/40" : "")}>
                  {STATUS_LABELS[app.status]}
                </span>
              </div>
              <p className="text-xs text-foreground/50 mt-0.5">{app.role}</p>

              {expanded && (
                <div className="mt-3 space-y-2">
                  {app.url && (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="text-xs font-mono text-foreground/50 underline underline-offset-2 break-all hover:text-foreground/80 block"
                    >
                      {app.url}
                    </a>
                  )}
                  {app.notes && (
                    <p className="text-xs text-foreground/45 leading-relaxed whitespace-pre-wrap">{app.notes}</p>
                  )}
                  <p className="text-[10px] text-foreground/25">
                    {DAY_NAMES_FULL[app.dayIndex]} · {format(new Date(app.createdAt), "d MMM HH:mm", { locale: ptBR })}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {!editing && (
          <div className="flex items-center gap-2 shrink-0 ml-1">
            <button
              onClick={e => { e.stopPropagation(); setEditing(true); setExpanded(true); }}
              className="text-[10px] font-bold text-foreground/20 hover:text-foreground/50 transition-colors touch-manipulation"
            >
              editar
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                if (!confirmDel) { setConfirmDel(true); }
                else onDelete(app.id);
              }}
              onBlur={() => setConfirmDel(false)}
              className={cn(
                "text-xs font-bold transition-colors touch-manipulation",
                confirmDel ? "text-foreground/60" : "text-foreground/20 hover:text-foreground/50"
              )}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const DAY_OPTIONS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export function VagasClient({
  initialApplications,
  currentScheduleId,
  todayIndex,
}: {
  initialApplications: Application[];
  currentScheduleId: string | null;
  todayIndex: number;
}) {
  const [applications, setApplications] = useState(initialApplications);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ company: "", role: "", url: "", notes: "", dayIndex: todayIndex });
  const [saving, setSaving] = useState(false);

  const byWeek = groupByWeek(applications);
  const weeks = [...byWeek.keys()];

  const totalApplied = applications.length;
  const totalInterview = applications.filter(a => a.status === "INTERVIEW" || a.status === "OFFER").length;
  const totalOffer = applications.filter(a => a.status === "OFFER").length;

  async function handleAdd() {
    if (!currentScheduleId || !draft.company.trim() || !draft.role.trim()) return;
    setSaving(true);
    const res = await fetch("/api/vagas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduleId: currentScheduleId,
        dayIndex: draft.dayIndex,
        company: draft.company.trim(),
        role: draft.role.trim(),
        url: draft.url.trim() || null,
        notes: draft.notes.trim() || null,
      }),
    });
    const data = await res.json();
    if (data.application) {
      const all = await fetch("/api/vagas?all=true");
      const allData = await all.json();
      if (allData.applications) setApplications(allData.applications);
    }
    setDraft({ company: "", role: "", url: "", notes: "", dayIndex: todayIndex });
    setAdding(false);
    setSaving(false);
  }

  async function handleUpdate(id: string, changes: Partial<Application>) {
    const res = await fetch(`/api/vagas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await res.json();
    if (data.application) {
      setApplications(prev => prev.map(a => a.id === id ? { ...a, ...data.application } : a));
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/vagas/${id}`, { method: "DELETE" });
    setApplications(prev => prev.filter(a => a.id !== id));
  }

  return (
    <div className="px-5 py-8 md:px-8 max-w-2xl mx-auto space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">Vagas</h1>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground/35 mt-1">
            Candidaturas registradas
          </p>
        </div>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="shrink-0 px-4 py-2.5 rounded-lg bg-foreground text-background text-sm font-bold hover:opacity-80 transition-opacity touch-manipulation mt-1"
          >
            + registrar
          </button>
        )}
      </div>

      {/* Add form */}
      {adding && (
        <div className="rounded-xl border border-border/30 bg-card px-4 py-4 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Nova candidatura</p>
          <input
            autoFocus
            value={draft.company}
            onChange={e => setDraft(d => ({ ...d, company: e.target.value }))}
            placeholder="Empresa*"
            style={{ fontSize: "16px" }}
            className="w-full text-sm font-bold bg-foreground/5 rounded-lg px-3 py-2 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25"
            onKeyDown={e => { if (e.key === "Escape") setAdding(false); }}
          />
          <input
            value={draft.role}
            onChange={e => setDraft(d => ({ ...d, role: e.target.value }))}
            placeholder="Cargo*"
            style={{ fontSize: "16px" }}
            className="w-full text-sm bg-foreground/5 rounded-lg px-3 py-2 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25 text-foreground/80"
          />
          <input
            value={draft.url}
            onChange={e => setDraft(d => ({ ...d, url: e.target.value }))}
            placeholder="Link para acompanhar (opcional)"
            style={{ fontSize: "16px" }}
            className="w-full text-xs font-mono bg-foreground/5 rounded-lg px-3 py-2 outline-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25 text-foreground/55"
          />
          <textarea
            value={draft.notes}
            onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))}
            placeholder="Notas (opcional)"
            rows={2}
            style={{ fontSize: "16px" }}
            className="w-full text-xs bg-foreground/5 rounded-lg px-3 py-2 outline-none resize-none border border-foreground/10 focus:border-foreground/30 placeholder:text-foreground/25 text-foreground/55"
          />
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={draft.dayIndex}
              onChange={e => setDraft(d => ({ ...d, dayIndex: parseInt(e.target.value) }))}
              style={{ fontSize: "16px" }}
              className="text-xs font-bold bg-foreground/5 rounded-lg px-3 py-2 outline-none border border-foreground/10 focus:border-foreground/30 text-foreground/60"
            >
              {DAY_OPTIONS.map((name, i) => (
                <option key={i} value={i}>{name}</option>
              ))}
            </select>
            <button
              onClick={handleAdd}
              disabled={saving || !draft.company.trim() || !draft.role.trim()}
              className="px-4 py-2 rounded-lg bg-foreground text-background text-sm font-bold hover:opacity-80 disabled:opacity-30 transition-opacity touch-manipulation"
            >
              {saving ? "salvando..." : "adicionar"}
            </button>
            <button
              onClick={() => { setAdding(false); setDraft({ company: "", role: "", url: "", notes: "", dayIndex: todayIndex }); }}
              className="text-sm font-bold text-foreground/30 hover:text-foreground/60 transition-colors touch-manipulation"
            >
              cancelar
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Aplicações</p>
          <p className="text-3xl font-black tabular-nums mt-1">{totalApplied}</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Entrevistas</p>
          <p className="text-3xl font-black tabular-nums mt-1">{totalInterview}</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Ofertas</p>
          <p className="text-3xl font-black tabular-nums mt-1">{totalOffer}</p>
        </div>
      </div>

      {applications.length === 0 && !adding && (
        <p className="text-sm text-foreground/30 font-medium">Nenhuma candidatura registrada ainda.</p>
      )}

      {/* By week */}
      {weeks.map(weekStart => {
        const apps = byWeek.get(weekStart)!;
        return (
          <section key={weekStart} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-foreground/35 shrink-0">
                {weekLabel(weekStart)}
              </span>
              <div className="flex-1 border-t border-foreground/10" />
              <span className="text-[10px] font-black text-foreground/25 shrink-0">{apps.length} vagas</span>
            </div>
            <div className="space-y-2">
              {apps.map(app => (
                <AppCard
                  key={app.id}
                  app={app}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

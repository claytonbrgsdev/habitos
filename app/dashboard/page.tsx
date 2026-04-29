import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { format, startOfWeek, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DAY_NAMES_FULL } from "@/lib/types";
import Link from "next/link";
import { TodaySection, TodayTask } from "./TodaySection";
import { WeeklyDeliverables, DeliverableGoal } from "./WeeklyDeliverables";
import { ensureWeekSchedule } from "@/lib/schedule";

function getCurrentWeekStart() {
  const mon = startOfWeek(new Date(), { weekStartsOn: 1 });
  return format(mon, "yyyy-MM-dd");
}

export default async function DashboardPage() {
  const session = await getSession();
  const weekStart = getCurrentWeekStart();

  const [schedule, goals] = await Promise.all([
    ensureWeekSchedule(weekStart),
    prisma.goal.findMany({
      where: { status: { not: "ARCHIVED" } },
      include: { progress: { where: { weekStart }, take: 1 } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7;

  const toTodayTask = (t: NonNullable<typeof schedule>["tasks"][number]): TodayTask => ({
    id: t.id,
    title: t.title,
    isFixed: t.isFixed,
    fixedHabitType: t.fixedHabitType,
    scheduledTime: t.scheduledTime,
    goalValue: t.goalValue,
    completed: t.completed,
  });

  const todayFixed = (schedule?.tasks.filter(t => t.dayIndex === todayIndex && t.isFixed) ?? []).map(toTodayTask);
  const todayTasks = (schedule?.tasks.filter(t => t.dayIndex === todayIndex && !t.isFixed) ?? []).map(toTodayTask);

  const deliverableGoals: DeliverableGoal[] = goals.map(g => ({
    id: g.id,
    title: g.title,
    status: g.status,
    weekProgress: g.progress[0]
      ? {
          id: g.progress[0].id,
          weekStart: g.progress[0].weekStart,
          patientNotes: g.progress[0].patientNotes,
          therapistNotes: g.progress[0].therapistNotes,
          adjustment: g.progress[0].adjustment,
        }
      : null,
  }));

  const countable = (t: NonNullable<typeof schedule>["tasks"][number]) =>
    t.fixedHabitType !== "WAKE_UP" && t.fixedHabitType !== "BEDTIME";
  const todayTotal = schedule?.tasks.filter(t => t.dayIndex === todayIndex && countable(t)).length ?? 0;
  const todayDone = schedule?.tasks.filter(t => t.dayIndex === todayIndex && countable(t) && t.completed).length ?? 0;
  const weekTotal = schedule?.tasks.filter(countable).length ?? 0;
  const weekDone = schedule?.tasks.filter(t => countable(t) && t.completed).length ?? 0;
  const activeGoals = goals.filter(g => g.status === "ACTIVE").length;

  const weekLabel = `${format(new Date(weekStart + "T12:00:00"), "d", { locale: ptBR })} – ${format(addDays(new Date(weekStart + "T12:00:00"), 6), "d 'de' MMMM", { locale: ptBR })}`;

  return (
    <div className="px-5 py-8 md:px-8 max-w-2xl mx-auto space-y-10">

      {/* Header */}
      <div>
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground/35 mb-1">
          {format(new Date(weekStart + "T12:00:00"), "d MMM", { locale: ptBR })} – {format(addDays(new Date(weekStart + "T12:00:00"), 6), "d MMM yyyy", { locale: ptBR })}
        </p>
        <h1 className="text-3xl font-black tracking-tight text-foreground">
          Olá, {session?.name?.split(" ")[0]}
        </h1>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Hoje</p>
          <p className="text-3xl font-black tabular-nums mt-1">{todayDone}<span className="text-lg text-foreground/25 font-bold">/{todayTotal}</span></p>
          <p className="text-[9px] font-bold tabular-nums text-foreground/25 mt-1">{weekDone}/{weekTotal} semana</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Metas</p>
          <p className="text-3xl font-black tabular-nums mt-1">{activeGoals}</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Dia</p>
          <p className="text-lg font-black mt-1 leading-tight">{DAY_NAMES_FULL[todayIndex]}</p>
        </div>
      </div>

      {/* Today */}
      <section className="space-y-4">
        <h2 className="text-[11px] font-black uppercase tracking-[0.15em] text-foreground/40">Hoje</h2>
        <TodaySection fixedTasks={todayFixed} customTasks={todayTasks} />
      </section>

      {/* Weekly deliverables */}
      {deliverableGoals.filter(g => g.status === "ACTIVE").length > 0 && (
        <WeeklyDeliverables
          goals={deliverableGoals}
          weekStart={weekStart}
          role={session?.role ?? "PATIENT"}
        />
      )}

      {/* Quick links */}
      <section className="space-y-3">
        <h2 className="text-[11px] font-black uppercase tracking-[0.15em] text-foreground/40">Acesso rápido</h2>
        <div className="flex gap-2 flex-wrap">
          <Link href="/dashboard/cronograma" className="px-4 py-2.5 rounded-lg bg-foreground text-background text-sm font-bold hover:opacity-80 transition-opacity">
            Cronograma
          </Link>
          {session?.role === "PATIENT" && (
            <Link href="/dashboard/metas" className="px-4 py-2.5 rounded-lg border border-border text-sm font-bold hover:bg-foreground/5 transition-colors">
              Metas
            </Link>
          )}
          {session?.role === "THERAPIST" && (
            <Link href="/dashboard/planejador" className="px-4 py-2.5 rounded-lg border border-border text-sm font-bold hover:bg-foreground/5 transition-colors">
              Planejador
            </Link>
          )}
        </div>
      </section>

    </div>
  );
}

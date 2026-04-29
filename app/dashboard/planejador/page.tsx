import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { format, startOfWeek, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PlanejadorClient } from "./PlanejadorClient";

function getWeekStart() {
  return format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
}

export default async function PlanejadorPage() {
  const session = await getSession();
  if (!session || session.role !== "THERAPIST") redirect("/dashboard");

  const weekStart = getWeekStart();

  const [goals, schedule] = await Promise.all([
    prisma.goal.findMany({
      include: { progress: { orderBy: { weekStart: "desc" }, take: 8 } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.weeklySchedule.findFirst({
      where: { weekStart },
      include: { tasks: true },
    }),
  ]);

  const countable = (t: NonNullable<typeof schedule>["tasks"][number]) =>
    t.fixedHabitType !== "WAKE_UP" && t.fixedHabitType !== "BEDTIME";
  const totalTasks = schedule?.tasks.filter(countable).length ?? 0;
  const completedTasks = schedule?.tasks.filter(t => countable(t) && t.completed).length ?? 0;
  const activeGoals = goals.filter(g => g.status === "ACTIVE").length;

  const weekLabel = format(new Date(weekStart + "T12:00:00"), "d MMM", { locale: ptBR })
    + " – "
    + format(addDays(new Date(weekStart + "T12:00:00"), 6), "d MMM yyyy", { locale: ptBR });

  return (
    <div className="px-5 py-8 md:px-8 max-w-xl mx-auto">
      <div className="mb-10">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground/35 mb-1">{weekLabel}</p>
        <h1 className="text-3xl font-black tracking-tight">Planejador</h1>
      </div>

      <div className="flex gap-8 mb-10 pb-8 border-b border-border/30">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Tarefas</p>
          <p className="text-3xl font-black tabular-nums mt-1">
            {completedTasks}
            <span className="text-xl text-foreground/25">/{totalTasks}</span>
          </p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground/35">Metas ativas</p>
          <p className="text-3xl font-black tabular-nums mt-1">{activeGoals}</p>
        </div>
      </div>

      <PlanejadorClient goals={goals} weekStart={weekStart} />
    </div>
  );
}

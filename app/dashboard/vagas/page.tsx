import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { format, startOfWeek } from "date-fns";
import { VagasClient } from "./VagasClient";
import { ensureWeekSchedule } from "@/lib/schedule";

export default async function VagasPage() {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") redirect("/dashboard");

  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const todayIndex = (new Date().getDay() + 6) % 7;

  const [applications, schedule] = await Promise.all([
    prisma.jobApplication.findMany({
      include: { schedule: { select: { weekStart: true } } },
      orderBy: [{ schedule: { weekStart: "desc" } }, { createdAt: "desc" }],
    }),
    ensureWeekSchedule(weekStart),
  ]);

  const serialized = applications.map(a => ({
    id: a.id,
    scheduleId: a.scheduleId,
    dayIndex: a.dayIndex,
    company: a.company,
    role: a.role,
    url: a.url,
    notes: a.notes,
    status: a.status,
    weekStart: a.schedule.weekStart,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <VagasClient
      initialApplications={serialized}
      currentScheduleId={schedule?.id ?? null}
      todayIndex={todayIndex}
    />
  );
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ scheduleId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { scheduleId } = await params;
  const body = await req.json();

  const schedule = await prisma.weeklySchedule.findUnique({
    where: { id: scheduleId },
    include: { tasks: true },
  });
  if (!schedule) return NextResponse.json({ error: "Agenda não encontrada" }, { status: 404 });

  const updates: Promise<unknown>[] = [];

  if (body.wakeTime !== undefined) {
    const ids = schedule.tasks
      .filter(t => t.isFixed && t.fixedHabitType === "WAKE_UP")
      .map(t => t.id);
    if (ids.length > 0) {
      updates.push(
        prisma.task.updateMany({
          where: { id: { in: ids } },
          data: { scheduledTime: body.wakeTime || null },
        })
      );
    }
  }

  if (body.sleepTime !== undefined) {
    const ids = schedule.tasks
      .filter(t => t.isFixed && t.fixedHabitType === "BEDTIME")
      .map(t => t.id);
    if (ids.length > 0) {
      updates.push(
        prisma.task.updateMany({
          where: { id: { in: ids } },
          data: { scheduledTime: body.sleepTime || null },
        })
      );
    }
  }

  await Promise.all(updates);

  const updated = await prisma.weeklySchedule.findUnique({
    where: { id: scheduleId },
    include: { tasks: { orderBy: [{ dayIndex: "asc" }, { sortOrder: "asc" }] } },
  });

  return NextResponse.json({ schedule: updated });
}

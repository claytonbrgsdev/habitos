import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await req.json();
  const { scheduleId, dayIndex, title, description, scheduledTime, category, goalValue, repeatFreq } = body;

  if (!scheduleId || dayIndex === undefined || !title) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
  }

  const lastTask = await prisma.task.findFirst({
    where: { scheduleId, dayIndex, isFixed: false },
    orderBy: { sortOrder: "desc" },
  });
  const sortOrder = lastTask ? lastTask.sortOrder + 1 : 10;

  const task = await prisma.task.create({
    data: { scheduleId, dayIndex, title, description, scheduledTime, category, goalValue, repeatFreq, sortOrder, isFixed: false },
  });

  return NextResponse.json({ task }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ensureWeekSchedule } from "@/lib/schedule";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const weekStart = searchParams.get("weekStart");

  const where = weekStart ? { weekStart } : {};

  const schedules = await prisma.weeklySchedule.findMany({
    where,
    include: { tasks: { orderBy: [{ dayIndex: "asc" }, { sortOrder: "asc" }] } },
    orderBy: { weekStart: "desc" },
  });

  return NextResponse.json({ schedules });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { weekStart } = await req.json();
  if (!weekStart) return NextResponse.json({ error: "weekStart obrigatório" }, { status: 400 });

  const schedule = await ensureWeekSchedule(weekStart);
  return NextResponse.json({ schedule }, { status: 201 });
}

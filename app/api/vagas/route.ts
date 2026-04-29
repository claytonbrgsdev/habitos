import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const scheduleId = searchParams.get("scheduleId");
  const dayIndex = searchParams.get("dayIndex");
  const all = searchParams.get("all") === "true";

  if (all) {
    const rows = await prisma.jobApplication.findMany({
      include: { schedule: { select: { weekStart: true } } },
      orderBy: [{ schedule: { weekStart: "desc" } }, { createdAt: "desc" }],
    });
    const applications = rows.map(({ schedule, ...a }) => ({ ...a, weekStart: schedule.weekStart }));
    return NextResponse.json({ applications });
  }

  const where: Record<string, unknown> = {};
  if (scheduleId) where.scheduleId = scheduleId;
  if (dayIndex !== null) where.dayIndex = parseInt(dayIndex);

  const applications = await prisma.jobApplication.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { scheduleId, dayIndex, company, role, url, notes } = await req.json();
  if (!scheduleId || dayIndex === undefined || !company || !role) {
    return NextResponse.json({ error: "scheduleId, dayIndex, company e role são obrigatórios" }, { status: 400 });
  }

  const application = await prisma.jobApplication.create({
    data: { scheduleId, dayIndex, company, role, url: url || null, notes: notes || null },
  });

  return NextResponse.json({ application }, { status: 201 });
}

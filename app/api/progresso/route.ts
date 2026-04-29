import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { goalId, weekStart, patientNotes, therapistNotes, adjustment } = await req.json();
  if (!goalId || !weekStart) {
    return NextResponse.json({ error: "goalId e weekStart obrigatórios" }, { status: 400 });
  }

  const existing = await prisma.goalProgress.findFirst({ where: { goalId, weekStart } });

  if (existing) {
    const updated = await prisma.goalProgress.update({
      where: { id: existing.id },
      data: {
        ...(patientNotes !== undefined && { patientNotes }),
        ...(therapistNotes !== undefined && { therapistNotes }),
        ...(adjustment !== undefined && { adjustment }),
      },
    });
    return NextResponse.json({ progress: updated });
  }

  const progress = await prisma.goalProgress.create({
    data: { goalId, weekStart, patientNotes, therapistNotes, adjustment },
  });
  return NextResponse.json({ progress }, { status: 201 });
}

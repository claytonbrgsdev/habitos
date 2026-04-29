import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ goalId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { goalId } = await params;
  const body = await req.json();

  const goal = await prisma.goal.update({
    where: { id: goalId },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.idealState !== undefined && { idealState: body.idealState }),
      ...(body.status !== undefined && { status: body.status }),
    },
    include: { progress: { orderBy: { weekStart: "desc" }, take: 4 } },
  });

  return NextResponse.json({ goal });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ goalId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (session.role !== "PATIENT") return NextResponse.json({ error: "Não autorizado" }, { status: 403 });

  const { goalId } = await params;
  await prisma.goal.delete({ where: { id: goalId } });
  return NextResponse.json({ ok: true });
}

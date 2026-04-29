import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { taskId } = await params;
  const body = await req.json();

  const task = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.scheduledTime !== undefined && { scheduledTime: body.scheduledTime }),
      ...(body.category !== undefined && { category: body.category }),
      ...(body.goalValue !== undefined && { goalValue: body.goalValue }),
      ...(body.repeatFreq !== undefined && { repeatFreq: body.repeatFreq }),
      ...(body.completed !== undefined && {
        completed: body.completed,
        completedAt: body.completed ? new Date().toISOString() : null,
      }),
      ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
    },
  });

  return NextResponse.json({ task });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { taskId } = await params;

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return NextResponse.json({ error: "Tarefa não encontrada" }, { status: 404 });
  if (task.isFixed) return NextResponse.json({ error: "Hábitos fixos não podem ser removidos" }, { status: 400 });

  await prisma.task.delete({ where: { id: taskId } });
  return NextResponse.json({ ok: true });
}

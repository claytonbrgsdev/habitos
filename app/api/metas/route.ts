import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const goals = await prisma.goal.findMany({
    include: { progress: { orderBy: { weekStart: "desc" }, take: 4 } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ goals });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (session.role !== "PATIENT") return NextResponse.json({ error: "Apenas paciente pode criar metas" }, { status: 403 });

  const { title, description, idealState } = await req.json();
  if (!title) return NextResponse.json({ error: "Título obrigatório" }, { status: 400 });

  const goal = await prisma.goal.create({ data: { title, description, idealState } });
  return NextResponse.json({ goal }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const application = await prisma.jobApplication.update({
    where: { id },
    data: {
      ...(body.company !== undefined && { company: body.company }),
      ...(body.role !== undefined && { role: body.role }),
      ...(body.url !== undefined && { url: body.url || null }),
      ...(body.notes !== undefined && { notes: body.notes || null }),
      ...(body.status !== undefined && { status: body.status }),
    },
  });

  return NextResponse.json({ application });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  await prisma.jobApplication.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}

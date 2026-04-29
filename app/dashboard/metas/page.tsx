import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { MetasClient } from "./MetasClient";

export default async function MetasPage() {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") redirect("/dashboard");

  const goals = await prisma.goal.findMany({
    include: { progress: { orderBy: { weekStart: "desc" }, take: 4 } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="px-5 py-8 md:px-8 max-w-xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight">Metas</h1>
        <p className="text-sm text-foreground/40 font-medium mt-1">O que você quer para você</p>
      </div>
      <MetasClient initialGoals={goals} />
    </div>
  );
}

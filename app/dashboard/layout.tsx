import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SessionProvider } from "@/lib/session-context";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <SessionProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar className="w-52 shrink-0" />
        <main className="flex flex-col flex-1 min-h-0 overflow-y-auto pb-16 md:pb-0">
          {children}
        </main>
      </div>
      <BottomNav />
    </SessionProvider>
  );
}

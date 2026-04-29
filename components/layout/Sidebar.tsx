"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/session-context";
import { cn } from "@/lib/utils";
import { LayoutDashboard, CalendarDays, Target, ClipboardList, Settings, LogOut, Briefcase } from "lucide-react";

const NAV_PATIENT = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/dashboard/cronograma", label: "Cronograma", icon: CalendarDays },
  { href: "/dashboard/metas", label: "Metas", icon: Target },
  { href: "/dashboard/vagas", label: "Vagas", icon: Briefcase },
  { href: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
];

const NAV_THERAPIST = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/dashboard/cronograma", label: "Cronograma", icon: CalendarDays },
  { href: "/dashboard/planejador", label: "Planejador", icon: ClipboardList },
  { href: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
];

export function Sidebar({ className }: { className?: string }) {
  const { user } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const nav = user?.role === "THERAPIST" ? NAV_THERAPIST : NAV_PATIENT;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className={cn("hidden md:flex flex-col h-full bg-sidebar border-r border-border", className)}>
      {/* Brand */}
      <div className="px-5 py-7 border-b border-border/40">
        <span className="text-xs font-black uppercase tracking-[0.2em] text-foreground">Hábitos</span>
        {user && (
          <p className="text-[11px] text-foreground/40 mt-1 truncate font-medium">{user.name}</p>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                active
                  ? "bg-foreground text-background"
                  : "text-foreground/50 hover:text-foreground hover:bg-foreground/5"
              )}
            >
              <Icon size={15} strokeWidth={active ? 2.2 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-5 border-t border-border/20 pt-3">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm font-medium text-foreground/40 hover:text-foreground hover:bg-foreground/5 transition-colors"
        >
          <LogOut size={15} strokeWidth={1.8} />
          Sair
        </button>
      </div>
    </aside>
  );
}

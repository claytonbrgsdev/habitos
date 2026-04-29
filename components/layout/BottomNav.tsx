"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/session-context";
import { cn } from "@/lib/utils";
import { LayoutDashboard, CalendarDays, Target, ClipboardList, Settings, Briefcase } from "lucide-react";

const NAV_PATIENT = [
  { href: "/dashboard", label: "INÍCIO", icon: LayoutDashboard },
  { href: "/dashboard/cronograma", label: "SEMANA", icon: CalendarDays },
  { href: "/dashboard/metas", label: "METAS", icon: Target },
  { href: "/dashboard/vagas", label: "VAGAS", icon: Briefcase },
  { href: "/dashboard/configuracoes", label: "CONFIG", icon: Settings },
];

const NAV_THERAPIST = [
  { href: "/dashboard", label: "INÍCIO", icon: LayoutDashboard },
  { href: "/dashboard/cronograma", label: "SEMANA", icon: CalendarDays },
  { href: "/dashboard/planejador", label: "PLANO", icon: ClipboardList },
  { href: "/dashboard/configuracoes", label: "CONFIG", icon: Settings },
];

export function BottomNav() {
  const { user } = useSession();
  const pathname = usePathname();
  const nav = user?.role === "THERAPIST" ? NAV_THERAPIST : NAV_PATIENT;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background border-t border-border">
      <div className="flex items-stretch h-16">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center flex-1 gap-1 transition-colors py-2",
                active ? "text-foreground" : "text-foreground/25 hover:text-foreground/60"
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.6} />
              <span className={cn(
                "text-[9px] font-black tracking-widest",
                active ? "text-foreground" : "text-foreground/25"
              )}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

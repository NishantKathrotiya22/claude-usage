"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Cpu, Folder, KeyRound, MonitorSmartphone } from "lucide-react";
import { cn } from "./ui";

const LINKS = [
  { href: "/", label: "Devices", icon: MonitorSmartphone },
  { href: "/usage", label: "Usage", icon: Cpu },
  { href: "/sessions", label: "Sessions", icon: Folder },
  { href: "/tokens", label: "OAuth Tokens", icon: KeyRound },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-card/40 p-4">
      <div className="mb-8 flex items-center gap-2 px-2">
        <Activity className="h-5 w-5 text-emerald-400" />
        <div>
          <div className="text-sm font-semibold leading-tight">Claude Monitor</div>
          <div className="text-[11px] text-muted-foreground">device & usage</div>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-2 text-[11px] text-muted-foreground">
        Internal ops tool · v1.0
      </div>
    </aside>
  );
}

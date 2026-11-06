"use client";

import {
  ClipboardListIcon,
  HandCoinsIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  ShirtIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboardIcon },
  { href: "/admin/orders", label: "Commandes", icon: ClipboardListIcon },
  { href: "/admin/products", label: "Pièces", icon: ShirtIcon },
  { href: "/admin/drops", label: "Drops", icon: SparklesIcon },
  { href: "/admin/sell-requests", label: "Propositions", icon: HandCoinsIcon },
  { href: "/admin/settings", label: "Mot de passe", icon: KeyRoundIcon },
];

function NavList({ pathname }: { pathname?: string }) {
  return (
    <ul className="flex scrollbar-none gap-1 overflow-x-auto lg:flex-col">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname?.startsWith(href);
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                active ? "bg-ink text-cream" : "hover:bg-sand",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminNav() {
  return <NavList pathname={usePathname()} />;
}

export function AdminNavFallback() {
  return <NavList />;
}

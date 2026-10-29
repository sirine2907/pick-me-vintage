"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav } from "@/lib/site";
import { cn } from "@/lib/utils";

export function NavLinks({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <ul className={className}>
      {mainNav.map((item) => {
        const base = item.href.split("?")[0];
        const active = pathname === base && !item.href.includes("?");
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn("link-hand rounded-sm")}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Static fallback used while the pathname is not yet known. */
export function NavLinksStatic({ className }: { className?: string }) {
  return (
    <ul className={className}>
      {mainNav.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="link-hand rounded-sm">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

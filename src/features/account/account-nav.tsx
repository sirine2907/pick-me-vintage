"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const accountLinks = [
  { href: "/account", label: "Commandes" },
  { href: "/account/wishlist", label: "Favoris" },
  { href: "/account/addresses", label: "Adresses" },
  { href: "/account/sell-requests", label: "Ventes proposées" },
] as const;

function Tabs({ active }: { active?: string }) {
  return (
    <ul className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {accountLinks.map((link) => {
        const current =
          active === link.href ||
          (link.href === "/account" && active?.startsWith("/account/orders"));
        return (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full px-4 text-sm transition-colors",
                current ? "bg-ink text-cream" : "bg-sand/60 hover:bg-sand",
              )}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AccountNav() {
  return <Tabs active={usePathname()} />;
}

export function AccountNavFallback() {
  return <Tabs />;
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useTransition } from "react";
import { cn } from "@/lib/utils";
import { type ShopFilters, serializeShopFilters } from "../filters";

type ShopNavigation = {
  filters: ShopFilters;
  pending: boolean;
  apply: (next: ShopFilters) => void;
};

const ShopNavigationContext = createContext<ShopNavigation | null>(null);

/**
 * Owns the URL <-> filter state sync for the shop. Every filter control calls
 * `apply`, which replaces the query string inside a transition so the grid can
 * show a pending state while the server renders the new results.
 */
export function ShopNavigationProvider({
  filters,
  children,
}: {
  filters: ShopFilters;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const apply = (next: ShopFilters) => {
    const query = serializeShopFilters(next);
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  };

  return (
    <ShopNavigationContext value={{ filters, pending, apply }}>{children}</ShopNavigationContext>
  );
}

export function useShopNavigation() {
  const value = use(ShopNavigationContext);
  if (!value) throw new Error("useShopNavigation must be used inside ShopNavigationProvider");
  return value;
}

export function PendingResults({ children }: { children: ReactNode }) {
  const { pending } = useShopNavigation();
  return (
    <div
      aria-busy={pending}
      className={cn("transition-opacity duration-200", pending && "pointer-events-none opacity-50")}
    >
      {children}
    </div>
  );
}

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { type ShopFilters, serializeShopFilters } from "../filters";

export function Pagination({ filters, pageCount }: { filters: ShopFilters; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (page: number) => {
    const query = serializeShopFilters({ ...filters, page });
    return query ? `/shop?${query}` : "/shop";
  };
  const current = filters.page;

  return (
    <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-2">
      {current > 1 && (
        <Link
          href={href(current - 1)}
          className="grid size-11 place-items-center rounded-full border border-border"
          aria-label="Page précédente"
        >
          <ChevronLeftIcon className="size-4" />
        </Link>
      )}
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
        <Link
          key={page}
          href={href(page)}
          aria-current={page === current ? "page" : undefined}
          className={cn(
            "grid size-11 place-items-center rounded-full text-sm",
            page === current ? "bg-ink text-cream" : "border border-border hover:bg-muted",
          )}
        >
          <span className="sr-only">Page </span>
          {page}
        </Link>
      ))}
      {current < pageCount && (
        <Link
          href={href(current + 1)}
          className="grid size-11 place-items-center rounded-full border border-border"
          aria-label="Page suivante"
        >
          <ChevronRightIcon className="size-4" />
        </Link>
      )}
    </nav>
  );
}

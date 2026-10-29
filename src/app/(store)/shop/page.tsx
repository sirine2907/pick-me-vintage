import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/session";
import { FilterPanel } from "@/features/catalog/components/filter-panel";
import { Pagination } from "@/features/catalog/components/pagination";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import {
  PendingResults,
  ShopNavigationProvider,
} from "@/features/catalog/components/shop-navigation";
import { ShopToolbar } from "@/features/catalog/components/shop-toolbar";
import { parseShopFilters } from "@/features/catalog/filters";
import {
  getEdits,
  getFilterOptions,
  getWishlistIds,
  searchProducts,
} from "@/features/catalog/queries";

export const metadata: Metadata = {
  title: "Shop vintage",
  description:
    "Browse one-of-a-kind vintage: filter by size, era, condition, colour and price. Every piece measured and honestly graded.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <header className="mb-8 max-w-2xl">
        <p className="eyebrow">The rail</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Shop every piece</h1>
        <p className="mt-3 text-muted-foreground">
          Each piece is the only one. Filter by your measurements, your era, your mood.
        </p>
      </header>
      <Suspense fallback={<ShopSkeleton />}>
        <ShopResults searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function ShopResults({ searchParams }: Pick<PageProps<"/shop">, "searchParams">) {
  const filters = parseShopFilters(await searchParams);
  const [results, options, edits, user] = await Promise.all([
    searchProducts(filters),
    getFilterOptions(),
    getEdits(),
    getCurrentUser(),
  ]);
  const wishlist = await getWishlistIds(user?.id);
  const edit = edits.find((e) => e.slug === filters.edit);

  return (
    <ShopNavigationProvider filters={filters}>
      {edit && (
        <div className="mb-8 rounded-2xl bg-sand/70 p-6">
          <p className="eyebrow">The edit</p>
          <h2 className="mt-1 text-3xl italic">{edit.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{edit.description}</p>
        </div>
      )}
      <div className="grid gap-10 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="pr-2 pb-6">
            <FilterPanel options={options} />
          </div>
        </aside>
        <section aria-label="Results">
          <ShopToolbar total={results.total} options={options} editTitle={edit?.title} />
          <PendingResults>
            {results.products.length > 0 ? (
              <>
                <ProductGrid products={results.products} wishlist={wishlist} priorityCount={2} />
                <Pagination filters={filters} pageCount={results.pageCount} />
              </>
            ) : (
              <EmptyState
                title="Nothing on the rail… yet"
                action={
                  <Button asChild variant="outline">
                    <Link href="/shop">Clear filters</Link>
                  </Button>
                }
              >
                No pieces match those filters right now. New finds land every week, so try loosening
                a filter or set a reminder for the next drop.
              </EmptyState>
            )}
          </PendingResults>
        </section>
      </div>
    </ShopNavigationProvider>
  );
}

function ShopSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_1fr]">
      <div className="hidden space-y-4 lg:block">
        <Skeleton className="h-11 rounded-full" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
      <div>
        <div className="mb-6 flex justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-11 w-44 rounded-full" />
        </div>
        <ProductGridSkeleton count={6} />
      </div>
    </div>
  );
}

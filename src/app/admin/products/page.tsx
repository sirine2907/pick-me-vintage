import { PlusIcon, SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { PRODUCT_STATUSES } from "@/features/admin/products/schema";
import { requireAdmin } from "@/features/auth/session";
import { ERA_LABELS } from "@/features/catalog/constants";
import type { ProductStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

const statusClass: Record<ProductStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  AVAILABLE: "bg-sage/50",
  SOLD: "bg-ink text-cream",
  ARCHIVED: "bg-sand",
};

export default function AdminProductsPage(props: PageProps<"/admin/products">) {
  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Every one-of-a-kind piece on (and off) the rail."
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <PlusIcon data-icon="inline-start" /> New product
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ProductTable searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function ProductTable({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const status = PRODUCT_STATUSES.find((s) => s === params.status);

  const products = await db.product.findMany({
    where: {
      ...(status && { status }),
      ...(q && {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { brand: { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    orderBy: { updatedAt: "desc" },
    include: { images: { orderBy: { position: "asc" }, take: 1 }, category: true },
    take: 200,
  });

  return (
    <div className="rounded-2xl bg-card ring-1 ring-border">
      <form className="flex flex-wrap gap-2 border-b border-border p-4" role="search">
        <div className="relative min-w-48 flex-1">
          <SearchIcon
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search title or brand"
            className="pl-9"
            aria-label="Search products"
          />
        </div>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {PRODUCT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm" className="h-9">
          Filter
        </Button>
      </form>
      {products.length === 0 ? (
        <EmptyState className="m-4 border-0" title="No products match">
          Try a different search, or add a new piece.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Piece</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Era · Size</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-border hover:bg-muted/40">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="flex items-center gap-3 font-medium"
                    >
                      <span className="relative aspect-[4/5] w-10 shrink-0 overflow-hidden rounded-md bg-sand">
                        {p.images[0] && (
                          <Image
                            src={mediaUrl(p.images[0].key)}
                            alt=""
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        )}
                      </span>
                      <span className="link-hand">{p.title}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{p.category.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {ERA_LABELS[p.era]} · {p.size}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={cn("rounded-full px-2.5 py-0.5 text-xs", statusClass[p.status])}
                    >
                      {p.status.charAt(0) + p.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatPrice(p.priceCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

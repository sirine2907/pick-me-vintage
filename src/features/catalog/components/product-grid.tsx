import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../queries";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  wishlist,
  className,
  priorityCount = 0,
}: {
  products: ProductCardData[];
  wishlist: Set<string>;
  className?: string;
  priorityCount?: number;
}) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6", className)}>
      {products.map((product, i) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            wishlisted={wishlist.has(product.id)}
            priority={i < priorityCount}
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <ul
      className={cn("grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6", className)}
      aria-busy="true"
      aria-label="Chargement des pièces"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton className="aspect-[4/5] rounded-2xl" />
          <Skeleton className="mt-3 h-3 w-2/3" />
          <Skeleton className="mt-2 h-4 w-4/5" />
        </li>
      ))}
    </ul>
  );
}

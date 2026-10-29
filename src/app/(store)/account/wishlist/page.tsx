import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { getWishlist } from "@/features/wishlist/queries";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <>
      <h1 className="text-4xl">Wishlist</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Hearts don&apos;t hold pieces, so if you love it, add it to your bag before someone else
        does.
      </p>
      <Suspense fallback={<ProductGridSkeleton count={3} className="lg:grid-cols-4" />}>
        <Wishlist />
      </Suspense>
    </>
  );
}

async function Wishlist() {
  const user = await requireUser("/account/wishlist");
  const products = await getWishlist(user.id);
  if (products.length === 0) {
    return (
      <EmptyState
        title="Nothing saved yet"
        action={
          <Button asChild>
            <Link href="/shop">Start hearting</Link>
          </Button>
        }
      >
        Tap the heart on any piece to keep it here while you decide.
      </EmptyState>
    );
  }
  return (
    <ProductGrid
      products={products}
      wishlist={new Set(products.map((p) => p.id))}
      className="lg:grid-cols-4"
    />
  );
}

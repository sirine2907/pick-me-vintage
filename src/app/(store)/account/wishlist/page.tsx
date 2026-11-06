import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { getWishlist } from "@/features/wishlist/queries";

export const metadata: Metadata = { title: "Favoris" };

export default function WishlistPage() {
  return (
    <>
      <h1 className="text-4xl">Favoris</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Un cœur ne réserve pas la pièce : si vous l&apos;aimez, ajoutez-la au panier avant
        quelqu&apos;un d&apos;autre.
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
        title="Aucun favori pour l'instant"
        action={
          <Button asChild>
            <Link href="/shop">Voir la boutique</Link>
          </Button>
        }
      >
        Touchez le cœur d&apos;une pièce pour la garder ici le temps de vous décider.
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

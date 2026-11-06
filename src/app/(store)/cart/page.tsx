import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RemoveFromBagButton } from "@/features/cart/components/remove-button";
import { ReservationTimer } from "@/features/cart/components/reservation-timer";
import { getCart } from "@/features/cart/queries";
import { FREE_SHIPPING_THRESHOLD_MILLIMES } from "@/features/cart/totals";
import { GoToCheckoutButton } from "@/features/checkout/components/go-to-checkout-button";
import { sizeLabel } from "@/features/catalog/constants";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = {
  title: "Mon panier",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl sm:text-5xl">Mon panier</h1>
      <p className="mt-2 text-muted-foreground">
        Chaque pièce vous est réservée 15 minutes dès que vous l&apos;ajoutez.
      </p>
      <Suspense fallback={<CartSkeleton />}>
        <CartContents />
      </Suspense>
    </div>
  );
}

async function CartContents() {
  const { items, totals } = await getCart();

  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-10"
        title="Votre panier est léger comme une plume"
        action={
          <Button asChild>
            <Link href="/shop">Voir la boutique</Link>
          </Button>
        }
      >
        Aucune pièce n&apos;est réservée pour vous. Si vous aviez ajouté quelque chose, les 15
        minutes sont peut-être écoulées et la pièce est de nouveau en vente.
      </EmptyState>
    );
  }

  const progress = Math.min(
    100,
    (totals.subtotalMillimes / FREE_SHIPPING_THRESHOLD_MILLIMES) * 100,
  );

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <section aria-label="Pièces dans votre panier">
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 py-5" data-testid="cart-item">
              <Link
                href={`/products/${item.slug}`}
                className="photo-frame relative aspect-[4/5] w-24 shrink-0 sm:w-28"
              >
                {item.image && (
                  <Image
                    src={item.image.url}
                    alt={item.image.alt}
                    fill
                    sizes="112px"
                    placeholder={item.image.blurDataUrl ? "blur" : "empty"}
                    blurDataURL={item.image.blurDataUrl ?? undefined}
                    className="object-cover"
                  />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {item.brand} · {sizeLabel(item.size)}
                    </p>
                    <h2 className="mt-1 font-heading text-lg leading-snug">
                      <Link href={`/products/${item.slug}`} className="link-hand">
                        {item.title}
                      </Link>
                    </h2>
                  </div>
                  <p className="shrink-0 font-medium">{formatPrice(item.priceMillimes)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <ReservationTimer expiresAt={item.expiresAt} />
                  <RemoveFromBagButton productId={item.productId} title={item.title} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border lg:sticky lg:top-24">
        <h2 className="text-2xl">Récapitulatif</h2>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              Sous-total ({totals.itemCount} {totals.itemCount === 1 ? "pièce" : "pièces"})
            </dt>
            <dd>{formatPrice(totals.subtotalMillimes)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Livraison</dt>
            <dd>
              {totals.shippingMillimes === 0 ? "Offerte" : formatPrice(totals.shippingMillimes)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd data-testid="cart-total">{formatPrice(totals.totalMillimes)}</dd>
          </div>
        </dl>
        <div className="mt-5">
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Progression vers la livraison offerte"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-sage" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {totals.freeShippingRemainingMillimes > 0
              ? `Plus que ${formatPrice(totals.freeShippingRemainingMillimes)} pour la livraison offerte`
              : "La livraison est offerte !"}
          </p>
        </div>
        <div className="mt-6">
          <GoToCheckoutButton />
        </div>
      </aside>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-5">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="aspect-[4/5] w-28 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-80 rounded-3xl" />
    </div>
  );
}

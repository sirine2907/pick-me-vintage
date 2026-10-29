import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/session";
import { RemoveFromBagButton } from "@/features/cart/components/remove-button";
import { ReservationTimer } from "@/features/cart/components/reservation-timer";
import { getCart } from "@/features/cart/queries";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/features/cart/totals";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { paymentProviderName } from "@/features/checkout/payments";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
};

export default function CartPage(props: PageProps<"/cart">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl sm:text-5xl">Your bag</h1>
      <p className="mt-2 text-muted-foreground">
        Every piece is held for you for 15 minutes from the moment you add it.
      </p>
      <Suspense fallback={<CartSkeleton />}>
        <CartContents searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function CartContents({ searchParams }: Pick<PageProps<"/cart">, "searchParams">) {
  const [{ items, totals }, user, params] = await Promise.all([
    getCart(),
    getCurrentUser(),
    searchParams,
  ]);
  const cancelled = params.checkout === "cancelled";

  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-10"
        title="Your bag is light as a feather"
        action={
          <Button asChild>
            <Link href="/shop">Browse the rail</Link>
          </Button>
        }
      >
        Nothing&apos;s being held for you right now. If you added something earlier, its 15 minutes
        may have run out and it&apos;s back on the rail for everyone.
      </EmptyState>
    );
  }

  const addresses = user
    ? await db.address.findMany({
        where: { userId: user.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      })
    : [];
  const progress = Math.min(100, (totals.subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100);

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <section aria-label="Pieces in your bag">
        {cancelled && (
          <p role="status" className="mb-6 rounded-2xl bg-sand p-4 text-sm">
            Checkout cancelled. Your pieces are still held for a little while longer.
          </p>
        )}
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
                      {item.brand} · Size {item.size}
                    </p>
                    <h2 className="mt-1 font-heading text-lg leading-snug">
                      <Link href={`/products/${item.slug}`} className="link-hand">
                        {item.title}
                      </Link>
                    </h2>
                  </div>
                  <p className="shrink-0 font-medium">{formatPrice(item.priceCents)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <ReservationTimer
                    expiresAt={item.expiresAt}
                    label={item.inCheckout ? "Held during checkout" : "Held for you"}
                  />
                  {!item.inCheckout && (
                    <RemoveFromBagButton productId={item.productId} title={item.title} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border lg:sticky lg:top-24">
        <h2 className="text-2xl">Summary</h2>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              Subtotal ({totals.itemCount} {totals.itemCount === 1 ? "piece" : "pieces"})
            </dt>
            <dd>{formatPrice(totals.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd>{totals.shippingCents === 0 ? "Free" : formatPrice(totals.shippingCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd data-testid="cart-total">{formatPrice(totals.totalCents)}</dd>
          </div>
        </dl>
        <div className="mt-5">
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Progress to free shipping"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-sage" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {totals.freeShippingRemainingCents > 0
              ? `${formatPrice(totals.freeShippingRemainingCents)} away from free shipping`
              : "You've unlocked free shipping."}
          </p>
        </div>
        <div className="mt-6">
          <CheckoutForm
            providerName={paymentProviderName()}
            addresses={addresses.map((a) => ({
              id: a.id,
              isDefault: a.isDefault,
              label: `${a.name}, ${a.line1}${a.line2 ? `, ${a.line2}` : ""}, ${a.city} ${a.postalCode}`,
            }))}
          />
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

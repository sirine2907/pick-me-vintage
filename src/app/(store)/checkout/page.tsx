import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/session";
import { ReservationTimer } from "@/features/cart/components/reservation-timer";
import { getCart } from "@/features/cart/queries";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import type { Governorate } from "@/features/account/schemas";
import { db } from "@/lib/db";
import { sizeLabel } from "@/features/catalog/constants";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = {
  title: "Commande",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <p className="eyebrow">Dernière étape</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Où livrer votre commande ?</h1>
      <p className="mt-2 text-muted-foreground">
        Pas de carte bancaire : vous payez en espèces à la réception.
      </p>
      <Suspense fallback={<Skeleton className="mt-10 h-[32rem] rounded-3xl" />}>
        <CheckoutContents />
      </Suspense>
    </div>
  );
}

async function CheckoutContents() {
  const [{ items, totals }, user] = await Promise.all([getCart(), getCurrentUser()]);

  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-10"
        title="Votre panier est vide"
        action={
          <Button asChild>
            <Link href="/shop">Voir la boutique</Link>
          </Button>
        }
      >
        Le temps de réservation est peut-être écoulé. Ajoutez à nouveau vos pièces pour commander.
      </EmptyState>
    );
  }

  // Signed-in customers get their default address filled in.
  const saved = user
    ? await db.address.findFirst({
        where: { userId: user.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      })
    : null;
  const defaults = saved
    ? {
        name: saved.name,
        phone: saved.phone,
        governorate: saved.governorate as Governorate,
        city: saved.city,
        line1: saved.line1,
        line2: saved.line2 ?? "",
        postalCode: saved.postalCode ?? "",
        email: user?.email ?? "",
      }
    : { email: user?.email ?? "" };

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <section
        aria-label="Adresse de livraison"
        className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border sm:p-8"
      >
        <CheckoutForm defaultValues={defaults} totalLabel={formatPrice(totals.totalMillimes)} />
      </section>

      <aside className="h-fit rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border lg:sticky lg:top-24">
        <h2 className="text-2xl">Votre commande</h2>
        <ul className="mt-4 divide-y divide-border">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-3 py-3">
              <div className="photo-frame relative aspect-[4/5] w-14 shrink-0">
                {item.image && (
                  <Image
                    src={item.image.url}
                    alt={item.image.alt}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading">{item.title}</p>
                <p className="text-xs text-muted-foreground">{sizeLabel(item.size)}</p>
                <ReservationTimer expiresAt={item.expiresAt} className="mt-1.5" />
              </div>
              <p className="shrink-0 text-sm">{formatPrice(item.priceMillimes)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Sous-total</dt>
            <dd>{formatPrice(totals.subtotalMillimes)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Livraison</dt>
            <dd>
              {totals.shippingMillimes === 0 ? "Offerte" : formatPrice(totals.shippingMillimes)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>À payer à la livraison</dt>
            <dd data-testid="checkout-total">{formatPrice(totals.totalMillimes)}</dd>
          </div>
        </dl>
        <Link href="/cart" className="link-hand mt-5 inline-block text-sm">
          Modifier le panier
        </Link>
      </aside>
    </div>
  );
}

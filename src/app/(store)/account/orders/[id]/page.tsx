import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDER_STATUS_LABELS, getOrderForUser } from "@/features/account/queries";
import { requireUser } from "@/features/auth/session";
import { type ShippingAddress, formatAddress } from "@/features/checkout/types";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Détail de la commande" };

const dateFormat = new Intl.DateTimeFormat("fr-TN", {
  dateStyle: "long",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});

export default function OrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      {params.then(({ id }) => (
        <OrderDetail id={id} />
      ))}
    </Suspense>
  );
}

async function OrderDetail({ id }: { id: string }) {
  const user = await requireUser(`/account/orders/${id}`);
  const order = await getOrderForUser(user.id, id);
  if (!order) notFound();
  const address = order.shippingAddress as ShippingAddress;

  return (
    <article className="max-w-3xl">
      <Link href="/account" className="link-hand text-sm text-muted-foreground">
        ← Toutes mes commandes
      </Link>
      <h1 className="mt-4 text-4xl">Commande {order.number}</h1>
      <p className="mt-2 text-muted-foreground">
        {ORDER_STATUS_LABELS[order.status]} · {dateFormat.format(order.createdAt)}
      </p>

      <ul className="mt-8 divide-y divide-border border-y border-border">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <div className="photo-frame relative aspect-[4/5] w-20 shrink-0">
              {item.imageUrl && (
                <Image src={item.imageUrl} alt="" fill sizes="80px" className="object-cover" />
              )}
            </div>
            <p className="flex-1 font-heading text-lg">{item.title}</p>
            <p>{formatPrice(item.priceMillimes)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <section aria-label="Adresse de livraison" className="text-sm">
          <h2 className="font-sans text-sm font-semibold">Livraison à</h2>
          <address className="mt-2 text-muted-foreground not-italic">
            {address.name}
            <br />
            {formatAddress(address)}
          </address>
        </section>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Sous-total</dt>
            <dd>{formatPrice(order.subtotalMillimes)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Livraison</dt>
            <dd>
              {order.shippingMillimes === 0 ? "Offerte" : formatPrice(order.shippingMillimes)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPrice(order.totalMillimes)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

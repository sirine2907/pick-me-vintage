import { CheckCircle2Icon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPhone } from "@/features/account/schemas";
import { LAST_ORDER_COOKIE } from "@/features/checkout/last-order";
import { type ShippingAddress, formatAddress } from "@/features/checkout/types";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Commande reçue", robots: { index: false } };

export default function CheckoutSuccessPage(props: PageProps<"/checkout/success">) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-14 sm:px-6">
      <Suspense fallback={<Skeleton className="h-[28rem] rounded-3xl" />}>
        <Confirmation searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Confirmation({
  searchParams,
}: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const { order: param } = await searchParams;
  const number = typeof param === "string" ? param.slice(0, 20) : null;
  // Only the browser that placed the order sees its details here; anyone
  // else is sent to the tracking page, which asks for the phone number.
  const lastOrder = (await cookies()).get(LAST_ORDER_COOKIE)?.value;
  if (!number || number !== lastOrder) redirect("/track");

  const order = await db.order.findUnique({ where: { number }, include: { items: true } });
  if (!order) redirect("/track");
  const address = order.shippingAddress as ShippingAddress;

  return (
    <div
      className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border sm:p-10"
      data-testid="order-confirmation"
    >
      <CheckCircle2Icon className="size-10 text-success" aria-hidden="true" />
      <p className="eyebrow mt-6">Commande {order.number}</p>
      <h1 className="mt-2 text-4xl">Merci {order.customerName.split(" ")[0]} !</h1>
      <p className="mt-3 text-muted-foreground">
        Votre commande est bien reçue. On vous appelle très vite pour la confirmer, puis elle part
        chez le livreur. Vous payez en espèces à la réception.
      </p>
      <p className="mt-4 flex items-center gap-2 text-sm">
        <PhoneIcon className="size-4" aria-hidden="true" />
        Nous vous appellerons au <strong className="font-medium">{formatPhone(order.phone)}</strong>
      </p>

      <ul className="mt-8 divide-y divide-border border-y border-border">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <div className="photo-frame relative aspect-[4/5] w-16 shrink-0">
              {item.imageKey && (
                <Image
                  src={mediaUrl(item.imageKey)}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              )}
            </div>
            <p className="flex-1 font-heading">{item.title}</p>
            <p className="text-sm">{formatPrice(item.priceMillimes)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Livraison</dt>
          <dd>{order.shippingMillimes === 0 ? "Offerte" : formatPrice(order.shippingMillimes)}</dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>À payer à la livraison</dt>
          <dd>{formatPrice(order.totalMillimes)}</dd>
        </div>
      </dl>
      <p className="mt-6 text-sm text-muted-foreground">
        Livraison à {address.name}, {formatAddress(address)}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Gardez votre numéro de commande <strong>{order.number}</strong> pour la suivre.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/shop">Continuer mes achats</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/track">Suivre ma commande</Link>
        </Button>
      </div>
    </div>
  );
}

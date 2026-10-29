import { CheckCircle2Icon, MailIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPaymentProvider } from "@/features/checkout/payments";
import type { ShippingAddress } from "@/features/checkout/payments/types";
import { completeCheckout } from "@/features/checkout/service";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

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
  const { session_id } = await searchParams;
  const sessionId = typeof session_id === "string" ? session_id.slice(0, 200) : null;
  let order = sessionId
    ? await db.order.findUnique({
        where: { checkoutSessionId: sessionId },
        include: { items: true },
      })
    : null;

  // If the webhook hasn't arrived yet, confirm with the provider directly.
  // Fulfilment is idempotent, so the webhook landing later is harmless.
  if (order?.status === "PENDING" && sessionId) {
    const paid = await getPaymentProvider()
      .retrievePaidSession(sessionId)
      .catch(() => null);
    if (paid) {
      await completeCheckout(paid);
      order = await db.order.findUnique({ where: { id: order.id }, include: { items: true } });
    }
  }

  if (!order) {
    return (
      <EmptyState
        title="We couldn't find that order"
        action={
          <Button asChild>
            <Link href="/account">See your orders</Link>
          </Button>
        }
      >
        If you just paid, your confirmation email is on its way. You can also find every order in
        your account.
      </EmptyState>
    );
  }

  const paid = order.status === "PAID" || order.status === "SHIPPED";
  const address = order.shippingAddress as ShippingAddress | null;

  return (
    <div
      className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border sm:p-10"
      data-testid="order-confirmation"
    >
      <CheckCircle2Icon className="size-10 text-success" aria-hidden="true" />
      <p className="eyebrow mt-6">Order {order.number}</p>
      <h1 className="mt-2 text-4xl">{paid ? "It's all yours." : "Almost there…"}</h1>
      <p className="mt-3 text-muted-foreground">
        {paid
          ? "Thank you for giving these pieces a second bloom. We'll wrap them in tissue and send tracking within 2–3 days."
          : "We're waiting for the payment to be confirmed. This page will show your order once it is."}
      </p>
      {paid && order.email && (
        <p className="mt-4 flex items-center gap-2 text-sm">
          <MailIcon className="size-4" aria-hidden="true" />A confirmation is on its way to{" "}
          <strong className="font-medium">{order.email}</strong>.
        </p>
      )}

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
            <p className="text-sm">{formatPrice(item.priceCents)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>Total paid</dt>
          <dd>{formatPrice(order.totalCents)}</dd>
        </div>
      </dl>
      {address && (
        <p className="mt-6 text-sm text-muted-foreground">
          Shipping to {address.name}, {address.line1}
          {address.line2 ? `, ${address.line2}` : ""}, {address.city} {address.postalCode},{" "}
          {address.country}
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/shop">Keep browsing</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/account">Your orders</Link>
        </Button>
      </div>
    </div>
  );
}

import { FlaskConicalIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BloomMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import type { ShippingAddress } from "@/features/checkout/payments/types";
import { mockPaymentsAllowed, paymentProviderName } from "@/features/checkout/payments";
import { MockPaymentForm } from "@/features/checkout/components/mock-payment-form";
import { getCurrentUser } from "@/features/auth/session";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Test checkout", robots: { index: false } };

/**
 * Simulated hosted checkout for the mock payment provider. Mirrors the shape
 * of Stripe Checkout so the full purchase flow can be exercised offline.
 */
export default function MockCheckoutPage({ params }: PageProps<"/checkout/mock/[sessionId]">) {
  return (
    <main id="main" className="min-h-dvh bg-muted/60 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <p className="mb-6 flex items-center justify-center gap-2 rounded-full bg-sage/40 px-4 py-2 text-center text-xs font-medium">
          <FlaskConicalIcon className="size-4" aria-hidden="true" />
          Test checkout: no real payment will be taken
        </p>
        <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
          {params.then(({ sessionId }) => (
            <MockCheckout sessionId={sessionId} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function MockCheckout({ sessionId }: { sessionId: string }) {
  if (paymentProviderName() !== "mock" || !mockPaymentsAllowed()) notFound();
  const order = await db.order.findUnique({
    where: { checkoutSessionId: sessionId },
    include: { items: true },
  });
  if (!order) notFound();
  const user = await getCurrentUser();
  const saved = order.shippingAddress as ShippingAddress | null;

  if (order.status !== "PENDING") {
    return (
      <div className="rounded-3xl bg-card p-8 text-center">
        <h1 className="text-3xl">This checkout has closed</h1>
        <p className="mt-2 text-muted-foreground">Status: {order.status.toLowerCase()}.</p>
        <Link href="/cart" className="link-hand mt-6 inline-block">
          Back to your bag
        </Link>
      </div>
    );
  }

  return (
    <div className="grid overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border md:grid-cols-2">
      <section className="bg-sand/50 p-8" aria-label="Order summary">
        <Link href="/cart?checkout=cancelled" className="link-hand text-sm text-muted-foreground">
          ← Back to Second Bloom
        </Link>
        <div className="mt-6 flex items-center gap-2">
          <BloomMark />
          <span className="font-heading text-lg">Second Bloom</span>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">Pay Second Bloom</p>
        <p className="font-heading text-4xl">{formatPrice(order.totalCents)}</p>
        <ul className="mt-6 space-y-3 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span>{item.title}</span>
              <span>{formatPrice(item.priceCents)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 border-t border-border pt-3 text-muted-foreground">
            <span>Shipping</span>
            <span>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</span>
          </li>
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">Order {order.number}</p>
      </section>
      <section className="p-8" aria-label="Payment details">
        <h1 className="mb-6 text-2xl">Pay with card</h1>
        <MockPaymentForm
          sessionId={sessionId}
          totalLabel={formatPrice(order.totalCents)}
          collectShipping={!saved}
          defaults={{
            email: order.email ?? user?.email ?? "",
            address: saved
              ? {
                  ...saved,
                  line2: saved.line2 ?? "",
                  region: saved.region ?? "",
                  country: saved.country as "US",
                }
              : {
                  name: user?.name ?? "",
                  line1: "",
                  line2: "",
                  city: "",
                  region: "",
                  postalCode: "",
                  country: "US",
                },
          }}
        />
      </section>
    </div>
  );
}

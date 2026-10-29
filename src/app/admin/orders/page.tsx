import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDER_STATUS_LABELS } from "@/features/account/queries";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { ShipButton } from "@/features/admin/orders/ship-button";
import { requireAdmin } from "@/features/auth/session";
import type { ShippingAddress } from "@/features/checkout/payments/types";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Orders" };

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export default function AdminOrdersPage() {
  return (
    <>
      <AdminPageHeader title="Orders" description="Paid orders to wrap and ship, plus history." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <OrderTable />
      </Suspense>
    </>
  );
}

async function OrderTable() {
  await requireAdmin();
  const orders = await db.order.findMany({
    where: { status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { title: true } } },
    take: 200,
  });
  if (orders.length === 0)
    return <EmptyState title="No orders yet">They&apos;ll show up here.</EmptyState>;

  return (
    <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
      <table className="w-full min-w-[48rem] text-left text-sm">
        <thead className="text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Pieces</th>
            <th className="px-4 py-3 font-medium">Ship to</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right font-medium">Total</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const address = order.shippingAddress as ShippingAddress | null;
            return (
              <tr key={order.id} className="border-t border-border align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{order.number}</p>
                  <p className="text-xs text-muted-foreground">
                    {dateFormat.format(order.paidAt ?? order.createdAt)}
                  </p>
                  <p className="text-xs text-muted-foreground">{order.email ?? "No email"}</p>
                </td>
                <td className="max-w-56 px-4 py-3">{order.items.map((i) => i.title).join(", ")}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {address
                    ? `${address.name}, ${address.city} ${address.postalCode}, ${address.country}`
                    : "—"}
                </td>
                <td className="px-4 py-3">{ORDER_STATUS_LABELS[order.status]}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatPrice(order.totalCents)}
                </td>
                <td className="px-4 py-3 text-right">
                  {order.status === "PAID" && <ShipButton orderId={order.id} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

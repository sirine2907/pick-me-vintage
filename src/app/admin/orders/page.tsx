import { MessageCircleIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPhone } from "@/features/account/schemas";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { OrderNote, OrderStatusButtons } from "@/features/admin/orders/order-actions";
import { requireAdmin } from "@/features/auth/session";
import { NEXT_STATUSES } from "@/features/checkout/orders";
import { ADMIN_STATUS } from "@/features/checkout/status";
import { type ShippingAddress, formatAddress } from "@/features/checkout/types";
import type { OrderStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Commandes" };

const dateFormat = new Intl.DateTimeFormat("fr-TN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});

const TABS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "todo", label: "À confirmer", statuses: ["PLACED"] },
  { key: "confirmed", label: "À expédier", statuses: ["CONFIRMED"] },
  { key: "shipped", label: "Chez le livreur", statuses: ["SHIPPED"] },
  { key: "delivered", label: "Livrées", statuses: ["DELIVERED"] },
  { key: "closed", label: "Annulées / retours", statuses: ["CANCELLED", "RETURNED"] },
];

export default function AdminOrdersPage(props: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminPageHeader
        title="Commandes"
        description="Appelez pour confirmer, remettez au livreur, puis marquez livrée quand l'argent est reçu."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <OrderList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function OrderList({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireAdmin();
  const { tab: tabParam } = await searchParams;
  const tab = TABS.find((t) => t.key === tabParam) ?? TABS[0];

  const [counts, orders] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.findMany({
      where: { status: { in: tab.statuses } },
      orderBy: { createdAt: tab.key === "todo" ? "asc" : "desc" },
      include: { items: { select: { id: true, title: true, priceMillimes: true } } },
      take: 200,
    }),
  ]);
  const countFor = (statuses: OrderStatus[]) =>
    counts.filter((c) => statuses.includes(c.status)).reduce((sum, c) => sum + c._count, 0);

  return (
    <div className="space-y-6">
      <nav aria-label="Filtrer les commandes" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/orders?tab=${t.key}`}
            aria-current={t.key === tab.key ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm ring-1 ring-border",
              t.key === tab.key ? "bg-ink text-cream ring-ink" : "bg-card hover:bg-muted",
            )}
          >
            {t.label} <span className="tabular-nums opacity-70">({countFor(t.statuses)})</span>
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <EmptyState title="Rien ici pour l'instant">Les commandes apparaîtront ici.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => {
            const address = order.shippingAddress as ShippingAddress;
            const whatsapp = `https://wa.me/216${order.phone}?text=${encodeURIComponent(
              `Bonjour ${order.customerName}, c'est Pick Me Vintage pour votre commande ${order.number}.`,
            )}`;
            return (
              <li
                key={order.id}
                className="grid gap-5 rounded-2xl bg-card p-5 ring-1 ring-border md:grid-cols-[1fr_1fr_14rem]"
                data-testid="admin-order"
              >
                <div className="min-w-0 space-y-1 text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{order.number}</span>
                    <span className="rounded-full bg-sage/40 px-2 py-0.5 text-xs">
                      {ADMIN_STATUS[order.status].label}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {dateFormat.format(order.createdAt)}
                  </p>
                  <p className="pt-2 font-medium">{order.customerName}</p>
                  <p className="flex flex-wrap gap-3">
                    <a
                      href={`tel:+216${order.phone}`}
                      className="link-hand inline-flex items-center gap-1"
                    >
                      <PhoneIcon className="size-3.5" aria-hidden="true" />
                      {formatPhone(order.phone)}
                    </a>
                    <a
                      href={whatsapp}
                      rel="noopener"
                      className="link-hand inline-flex items-center gap-1"
                    >
                      <MessageCircleIcon className="size-3.5" aria-hidden="true" />
                      WhatsApp
                    </a>
                  </p>
                  <p className="text-muted-foreground">{formatAddress(address)}</p>
                  {order.email && <p className="text-muted-foreground">{order.email}</p>}
                  {order.note && (
                    <p className="mt-2 rounded-lg bg-sand/60 p-2 text-xs">
                      <span className="font-medium">Message du client :</span> {order.note}
                    </p>
                  )}
                </div>
                <div className="text-sm">
                  <ul className="space-y-1">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">{item.title}</span>
                        <span className="tabular-nums">{formatPrice(item.priceMillimes)}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 text-muted-foreground">
                      <span>Livraison</span>
                      <span className="tabular-nums">{formatPrice(order.shippingMillimes)}</span>
                    </li>
                  </ul>
                  <p className="mt-2 flex justify-between border-t border-border pt-2 font-semibold">
                    <span>À encaisser</span>
                    <span className="tabular-nums">{formatPrice(order.totalMillimes)}</span>
                  </p>
                </div>
                <div className="space-y-3">
                  <OrderStatusButtons
                    orderId={order.id}
                    number={order.number}
                    next={NEXT_STATUSES[order.status]}
                  />
                  <OrderNote orderId={order.id} initial={order.adminNote ?? ""} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

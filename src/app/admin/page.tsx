import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDER_STATUS_LABELS } from "@/features/account/queries";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { RevenueChart } from "@/features/admin/components/revenue-chart";
import { getDashboardStats } from "@/features/admin/stats";
import { requireAdmin } from "@/features/auth/session";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard" };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export default function AdminDashboardPage() {
  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="How the rail is doing."
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <PlusIcon data-icon="inline-start" /> New product
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  await requireAdmin();
  const stats = await getDashboardStats();
  const tiles = [
    {
      label: "Revenue, 30 days",
      value: formatPrice(stats.revenue30Cents),
      note: `${stats.orders30} orders`,
    },
    { label: "Average order", value: formatPrice(stats.averageOrderCents), note: "last 30 days" },
    {
      label: "Revenue, all time",
      value: formatPrice(stats.revenueAllTimeCents),
      note: `${stats.ordersAllTime} orders`,
    },
    {
      label: "On the rail",
      value: String(stats.availableProducts),
      note: `${stats.liveHolds} in bags right now`,
    },
  ];

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl bg-card p-5 ring-1 ring-border">
            <dt className="text-sm text-muted-foreground">{tile.label}</dt>
            <dd className="mt-2 font-heading text-3xl tabular-nums">{tile.value}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{tile.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section
          className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6"
          aria-labelledby="revenue-heading"
        >
          <h2 id="revenue-heading" className="font-sans text-base font-semibold">
            Daily revenue
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">Paid orders, last 30 days</p>
          <RevenueChart data={stats.daily} />
        </section>

        <section
          className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6"
          aria-labelledby="todo-heading"
        >
          <h2 id="todo-heading" className="font-sans text-base font-semibold">
            Needs your eye
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3 rounded-xl bg-sand/50 p-3">
              <span>
                <strong className="font-semibold">{stats.pendingSellRequests}</strong> sell requests
                to review
              </span>
              <Link href="/admin/sell-requests" className="link-hand shrink-0">
                Review
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-xl bg-sand/50 p-3">
              <span>
                <strong className="font-semibold">
                  {stats.recent.filter((o) => o.status === "PAID").length}
                </strong>{" "}
                paid orders to ship
              </span>
              <Link href="/admin/orders" className="link-hand shrink-0">
                Ship
              </Link>
            </li>
          </ul>
          <h3 className="mt-6 font-sans text-sm font-semibold">Best-selling categories</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {stats.topCategories.map((c) => (
              <li key={c.name} className="flex justify-between">
                <span>{c.name}</span>
                <span className="text-muted-foreground tabular-nums">{c.sold} sold</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section
        className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6"
        aria-labelledby="recent-heading"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="recent-heading" className="font-sans text-base font-semibold">
            Recent orders
          </h2>
          <Link href="/admin/orders" className="link-hand text-sm">
            All orders
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Order</th>
                <th className="pb-2 font-medium">Customer</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((order) => (
                <tr key={order.id} className="border-t border-border">
                  <td className="py-3 font-medium">{order.number}</td>
                  <td className="py-3 text-muted-foreground">{order.email ?? "Guest"}</td>
                  <td className="py-3 text-muted-foreground">
                    {dateFormat.format(order.paidAt ?? order.createdAt)}
                  </td>
                  <td className="py-3">{ORDER_STATUS_LABELS[order.status]}</td>
                  <td className="py-3 text-right tabular-nums">{formatPrice(order.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

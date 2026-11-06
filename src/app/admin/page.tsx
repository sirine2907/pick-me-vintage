import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_STATUS } from "@/features/checkout/status";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { RevenueChart } from "@/features/admin/components/revenue-chart";
import { getDashboardStats } from "@/features/admin/stats";
import { requireAdmin } from "@/features/auth/session";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Tableau de bord" };

/** "1 commande", "3 commandes" */
function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

const dateFormat = new Intl.DateTimeFormat("fr-TN", {
  month: "short",
  day: "numeric",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});

export default function AdminDashboardPage() {
  return (
    <>
      <AdminPageHeader
        title="Tableau de bord"
        description="Comment va la boutique."
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <PlusIcon data-icon="inline-start" /> Nouvelle pièce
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
      label: "Encaissé, 30 jours",
      value: formatPrice(stats.revenue30Millimes),
      note: plural(stats.orders30, "commande livrée", "commandes livrées"),
    },
    {
      label: "À encaisser",
      value: formatPrice(stats.openMillimes),
      note: plural(stats.openOrders, "commande en cours", "commandes en cours"),
    },
    {
      label: "Encaissé, total",
      value: formatPrice(stats.revenueAllTimeMillimes),
      note: plural(stats.ordersAllTime, "commande livrée", "commandes livrées"),
    },
    {
      label: "En vente",
      value: String(stats.availableProducts),
      note: `${stats.liveHolds} dans des paniers en ce moment`,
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
            Encaissé par jour
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">Commandes livrées, 30 derniers jours</p>
          <RevenueChart data={stats.daily} />
        </section>

        <section
          className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6"
          aria-labelledby="todo-heading"
        >
          <h2 id="todo-heading" className="font-sans text-base font-semibold">
            À faire
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3 rounded-xl bg-sand/50 p-3">
              <span>
                <strong className="font-semibold">{stats.ordersToConfirm}</strong>{" "}
                {stats.ordersToConfirm === 1 ? "commande" : "commandes"} à confirmer par téléphone
              </span>
              <Link href="/admin/orders?tab=todo" className="link-hand shrink-0">
                Appeler
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-xl bg-sand/50 p-3">
              <span>
                <strong className="font-semibold">{stats.ordersToShip}</strong>{" "}
                {stats.ordersToShip === 1 ? "commande" : "commandes"} à remettre au livreur
              </span>
              <Link href="/admin/orders?tab=confirmed" className="link-hand shrink-0">
                Voir
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-xl bg-sand/50 p-3">
              <span>
                <strong className="font-semibold">{stats.pendingSellRequests}</strong>{" "}
                {stats.pendingSellRequests === 1 ? "proposition" : "propositions"}
                de vente à étudier
              </span>
              <Link href="/admin/sell-requests" className="link-hand shrink-0">
                Voir
              </Link>
            </li>
          </ul>
          <h3 className="mt-6 font-sans text-sm font-semibold">Catégories qui partent le mieux</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {stats.topCategories.map((c) => (
              <li key={c.name} className="flex justify-between">
                <span>{c.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {plural(c.sold, "vendue", "vendues")}
                </span>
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
            Dernières commandes
          </h2>
          <Link href="/admin/orders" className="link-hand text-sm">
            Toutes les commandes
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Commande</th>
                <th className="pb-2 font-medium">Client</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Statut</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((order) => (
                <tr key={order.id} className="border-t border-border">
                  <td className="py-3 font-medium">{order.number}</td>
                  <td className="py-3 text-muted-foreground">{order.customerName}</td>
                  <td className="py-3 text-muted-foreground">
                    {dateFormat.format(order.createdAt)}
                  </td>
                  <td className="py-3">{ADMIN_STATUS[order.status].label}</td>
                  <td className="py-3 text-right tabular-nums">
                    {formatPrice(order.totalMillimes)}
                  </td>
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

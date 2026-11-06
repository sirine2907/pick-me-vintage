import { ArrowRightIcon, LayoutDashboardIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDER_STATUS_LABELS, getAccountOverview } from "@/features/account/queries";
import { signOutAction } from "@/features/auth/actions";
import { requireUser } from "@/features/auth/session";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Commandes" };

const dateFormat = new Intl.DateTimeFormat("fr-TN", {
  dateStyle: "medium",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});

export default function AccountPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const user = await requireUser("/account");
  const { orders, wishlistCount, sellRequestCount } = await getAccountOverview(user.id);
  const firstName = user.name?.split(" ")[0];

  return (
    <div className="space-y-12">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl sm:text-5xl">Bonjour{firstName ? ` ${firstName}` : ""} !</h1>
          <p className="mt-2 text-muted-foreground">Connecté·e avec {user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === "ADMIN" && (
            <Button asChild variant="brand">
              <Link href="/admin">
                <LayoutDashboardIcon data-icon="inline-start" /> Espace admin
              </Link>
            </Button>
          )}
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Se déconnecter
            </Button>
          </form>
        </div>
      </header>

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Commandes", value: orders.length, href: "/account" },
          { label: "Favoris", value: wishlistCount, href: "/account/wishlist" },
          { label: "Ventes proposées", value: sellRequestCount, href: "/account/sell-requests" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5">
            <dt className="text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
            <dd className="mt-1 font-heading text-3xl">
              <Link href={stat.href} className="link-hand">
                {stat.value}
              </Link>
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="orders-heading">
        <h2 id="orders-heading" className="mb-5 text-2xl">
          Mes commandes
        </h2>
        {orders.length === 0 ? (
          <EmptyState
            title="Pas encore de commande"
            action={
              <Button asChild>
                <Link href="/shop">Trouver ma première pièce</Link>
              </Button>
            }
          >
            Votre première trouvaille vous attend quelque part sur le portant.
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="group flex items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-border transition hover:ring-ink/30"
                >
                  <div className="flex -space-x-4">
                    {order.items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="relative aspect-[4/5] w-14 overflow-hidden rounded-lg bg-sand ring-2 ring-card"
                      >
                        {item.imageUrl && (
                          <Image
                            src={item.imageUrl}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {order.number}
                      <span className="ml-2 rounded-full bg-sage/40 px-2 py-0.5 text-xs font-normal">
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {dateFormat.format(order.createdAt)} ·{" "}
                      {order.items.map((i) => i.title).join(", ")}
                    </p>
                  </div>
                  <p className="hidden font-medium sm:block">{formatPrice(order.totalMillimes)}</p>
                  <ArrowRightIcon
                    className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-14 w-72" />
      <div className="grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { ReviewForm } from "@/features/admin/sell-requests/review-form";
import { requireAdmin } from "@/features/auth/session";
import { CONDITION_LABELS, ERA_LABELS } from "@/features/catalog/constants";
import { SELL_STATUS } from "@/features/sell/status";
import type { SellRequestStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sell requests" };

const FILTERS = ["open", "ACCEPTED", "DECLINED", "all"] as const;
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

export default function AdminSellRequestsPage(props: PageProps<"/admin/sell-requests">) {
  return (
    <>
      <AdminPageHeader
        title="Sell requests"
        description="Pieces customers would like to sell to us."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Requests searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Requests({ searchParams }: Pick<PageProps<"/admin/sell-requests">, "searchParams">) {
  await requireAdmin();
  const requested = (await searchParams).filter;
  const filter = FILTERS.find((f) => f === requested) ?? "open";
  const statuses: SellRequestStatus[] | undefined =
    filter === "open" ? ["SUBMITTED", "REVIEWING"] : filter === "all" ? undefined : [filter];
  const requests = await db.sellRequest.findMany({
    where: statuses ? { status: { in: statuses } } : {},
    orderBy: { createdAt: "desc" },
    include: { photos: true, user: { select: { email: true, name: true } } },
    take: 100,
  });

  return (
    <>
      <nav aria-label="Filter requests" className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "open" ? "/admin/sell-requests" : `/admin/sell-requests?filter=${f}`}
            aria-current={f === filter ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm capitalize",
              f === filter ? "bg-ink text-cream" : "bg-sand/60 hover:bg-sand",
            )}
          >
            {f === "open" ? "To review" : f.toLowerCase()}
          </Link>
        ))}
      </nav>
      {requests.length === 0 ? (
        <EmptyState title="All caught up">No requests here right now.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => (
            <li key={r.id} className="rounded-2xl bg-card p-5 ring-1 ring-border">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex gap-2">
                  {r.photos.slice(0, 3).map((photo) => (
                    <a
                      key={photo.id}
                      href={mediaUrl(photo.key)}
                      target="_blank"
                      rel="noreferrer"
                      className="relative aspect-[4/5] w-20 overflow-hidden rounded-lg bg-sand"
                    >
                      <Image
                        src={mediaUrl(photo.key)}
                        alt={`Photo of ${r.title}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </a>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-xl">{r.title}</h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs",
                        SELL_STATUS[r.status].className,
                      )}
                    >
                      {SELL_STATUS[r.status].label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.brand} · {r.category} · size {r.size} · {CONDITION_LABELS[r.condition]}
                    {r.era && ` · ${ERA_LABELS[r.era]}`}
                    {r.askingPriceCents && ` · hoping for ${formatPrice(r.askingPriceCents)}`}
                  </p>
                  <p className="mt-2 text-sm">{r.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    From {r.user.name ?? r.user.email} ({r.user.email}) ·{" "}
                    {dateFormat.format(r.createdAt)}
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-4">
                <ReviewForm
                  id={r.id}
                  status={r.status}
                  offer={r.offerCents ? String(r.offerCents / 100) : ""}
                  notes={r.adminNotes ?? ""}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

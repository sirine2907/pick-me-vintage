import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/features/auth/session";
import { CONDITION_LABELS } from "@/features/catalog/constants";
import { SELL_STATUS } from "@/features/sell/status";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ventes proposées" };

const dateFormat = new Intl.DateTimeFormat("fr-TN", {
  dateStyle: "medium",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});

export default function SellRequestsPage() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Ventes proposées</h1>
          <p className="mt-2 text-muted-foreground">
            Les pièces que vous nous avez proposées, et nos réponses.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/sell">Proposer une autre pièce</Link>
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
        <Requests />
      </Suspense>
    </>
  );
}

async function Requests() {
  const user = await requireUser("/account/sell-requests");
  const requests = await db.sellRequest.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { photos: { take: 1 } },
  });
  if (requests.length === 0) {
    return (
      <EmptyState
        title="Rien d'envoyé pour l'instant"
        action={
          <Button asChild>
            <Link href="/sell">Vendre chez nous</Link>
          </Button>
        }
      >
        Un pull jamais porté, une veste qui mérite mieux ? On adorerait la voir.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-3">
      {requests.map((r) => (
        <li key={r.id} className="flex gap-4 rounded-2xl bg-card p-4 ring-1 ring-border">
          <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
            {r.photos[0] && (
              <Image
                src={mediaUrl(r.photos[0].key)}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-lg">{r.title}</h2>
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
              {r.brand} · {r.category} · taille {r.size} · {CONDITION_LABELS[r.condition]} · envoyée
              le {dateFormat.format(r.createdAt)}
            </p>
            {r.offerMillimes && (
              <p className="mt-2 text-sm font-medium">
                Notre offre : {formatPrice(r.offerMillimes)}
              </p>
            )}
            {r.adminNotes && <p className="mt-1 text-sm italic">“{r.adminNotes}”</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { DeleteDropButton, DropDialog } from "@/features/admin/drops/drop-dialog";
import { requireAdmin } from "@/features/auth/session";
import { dropStatus } from "@/features/drops/queries";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Drops" };

const fmt = new Intl.DateTimeFormat("fr-TN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Tunis",
  hourCycle: "h23",
});
const STATUS_LABELS: Record<string, string> = {
  live: "en cours",
  upcoming: "à venir",
  ended: "terminé",
};

/** `datetime-local` wants "YYYY-MM-DDTHH:mm" in local time. */
/** Date -> "2026-11-10T20:00" in Tunisian time, for a datetime-local input. */
function toLocalInput(date: Date | null) {
  if (!date) return "";
  // The sv-SE locale formats as "2026-11-10 20:00:00".
  return date.toLocaleString("sv-SE", { timeZone: "Africa/Tunis" }).replace(" ", "T").slice(0, 16);
}

export default function AdminDropsPage() {
  return (
    <>
      <AdminPageHeader
        title="Drops"
        description="Des sorties à thème. Les pièces d'un drop restent cachées jusqu'à l'ouverture."
        actions={<DropDialog />}
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <DropList />
      </Suspense>
    </>
  );
}

async function DropList() {
  await requireAdmin();
  const drops = await db.drop.findMany({
    orderBy: { startsAt: "desc" },
    include: { _count: { select: { products: true, reminders: true } } },
  });
  return (
    <ul className="space-y-3">
      {drops.map((drop) => {
        const status = dropStatus(drop);
        return (
          <li
            key={drop.id}
            className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-5 ring-1 ring-border"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-xl">{drop.title}</h2>
                <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs capitalize">
                  {STATUS_LABELS[status] ?? status}
                </span>
                {drop.featured && (
                  <span className="rounded-full bg-sage/50 px-2.5 py-0.5 text-xs">En une</span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Ouverture {fmt.format(drop.startsAt)} · {drop._count.products} pièces ·{" "}
                {drop._count.reminders} rappels
              </p>
            </div>
            <div className="flex gap-2">
              <DropDialog
                drop={{
                  id: drop.id,
                  title: drop.title,
                  subtitle: drop.subtitle,
                  description: drop.description,
                  startsAt: toLocalInput(drop.startsAt),
                  endsAt: toLocalInput(drop.endsAt),
                  tone: drop.tone as "terracotta",
                  featured: drop.featured,
                }}
              />
              <DeleteDropButton id={drop.id} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

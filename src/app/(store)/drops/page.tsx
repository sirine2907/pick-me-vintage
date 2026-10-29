import { CalendarDaysIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DropReminderForm } from "@/features/alerts/forms";
import { getCurrentUser } from "@/features/auth/session";
import { getDropsCalendar } from "@/features/drops/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Drops calendar",
  description:
    "Upcoming curated vintage drops at Second Bloom. Set a reminder and get first pick of one-of-a-kind pieces.",
  alternates: { canonical: "/drops" },
};

const toneClass: Record<string, string> = {
  terracotta: "bg-terracotta/25",
  rose: "bg-rose/35",
  sage: "bg-sage/40",
  sand: "bg-sand",
};

// Drops open on the shop's local clock, whatever timezone the server runs in.
const timeZone = "America/Los_Angeles";
const dayFormat = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone });
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone });
const fullFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "long",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export default function DropsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
      <p className="eyebrow">Drops calendar</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">What&apos;s coming to the rail</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        We release pieces in small, themed drops. Set a reminder and we&apos;ll email you an hour
        before the doors open.
      </p>
      <Suspense fallback={<DropsSkeleton />}>
        <Calendar />
      </Suspense>
    </div>
  );
}

async function Calendar() {
  const [drops, user] = await Promise.all([getDropsCalendar(), getCurrentUser()]);
  if (drops.length === 0) {
    return (
      <EmptyState className="mt-10" title="The calendar's having a quiet moment">
        We&apos;re out sourcing. Join the letter in the footer to hear about the next drop first.
      </EmptyState>
    );
  }

  return (
    <ol className="mt-12 space-y-6">
      {drops.map((drop) => (
        <li
          key={drop.id}
          className={cn(
            "grid gap-6 overflow-hidden rounded-3xl p-5 sm:grid-cols-[6rem_1fr] sm:p-7 lg:grid-cols-[6rem_1fr_16rem]",
            toneClass[drop.tone] ?? "bg-sand",
          )}
        >
          <div className="flex items-center gap-3 sm:block sm:text-center">
            <p className="font-heading text-5xl leading-none">{dayFormat.format(drop.startsAt)}</p>
            <p className="eyebrow mt-1 text-foreground/70">{monthFormat.format(drop.startsAt)}</p>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium",
                  drop.status === "live" ? "bg-ink text-cream" : "bg-paper/80",
                )}
              >
                {drop.status === "live" ? "Live now" : "Coming soon"}
              </span>
              <span className="text-xs text-foreground/70">{drop.subtitle}</span>
            </div>
            <h2 className="mt-3 text-3xl">{drop.title}</h2>
            <p className="mt-2 text-sm text-foreground/80">{drop.description}</p>
            <p className="mt-3 flex items-center gap-2 text-sm">
              <CalendarDaysIcon className="size-4" aria-hidden="true" />
              {drop.status === "live" ? "Opened " : "Opens "}
              <time dateTime={drop.startsAt.toISOString()}>{fullFormat.format(drop.startsAt)}</time>
            </p>
            <div className="mt-5 max-w-md">
              {drop.status === "live" ? (
                <Button asChild>
                  <Link href="/shop">Shop the drop</Link>
                </Button>
              ) : (
                <DropReminderForm dropId={drop.id} defaultEmail={user?.email ?? undefined} />
              )}
            </div>
          </div>
          <div className="hidden grid-cols-3 gap-2 self-center lg:grid" aria-hidden="true">
            {drop.previews.slice(0, 3).map((image) => (
              <div key={image.url} className="relative aspect-[4/5] overflow-hidden rounded-xl">
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes="5rem"
                  className={cn("object-cover", drop.status !== "live" && "blur-[2px] saturate-75")}
                />
              </div>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

function DropsSkeleton() {
  return (
    <div className="mt-12 space-y-6">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-56 rounded-3xl" />
      ))}
    </div>
  );
}

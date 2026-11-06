"use client";

import { TimerIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { describeCountdown, formatCountdown, remainingMs } from "../reservation-time";

/**
 * Live countdown for a reservation. Screen readers get a polite update once a
 * minute (not every second); when the hold runs out the page refreshes so the
 * piece drops out of the bag.
 */
export function ReservationTimer({
  expiresAt,
  className,
  label = "Réservée pour vous",
}: {
  expiresAt: string;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [ms, setMs] = useState<number | null>(null);
  const refreshed = useRef(false);

  useEffect(() => {
    const tick = () => {
      const left = remainingMs(expiresAt);
      setMs(left);
      if (left <= 0 && !refreshed.current) {
        refreshed.current = true;
        router.refresh();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, router]);

  const urgent = ms !== null && ms < 3 * 60_000;
  const spoken = ms === null ? "" : describeCountdown(ms);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
        urgent ? "bg-terracotta-deep text-primary-foreground" : "bg-sage/40 text-foreground",
        className,
      )}
      data-testid="reservation-timer"
    >
      <TimerIcon className="size-3.5" aria-hidden="true" />
      <span aria-hidden="true">
        {label} · {ms === null ? "15:00" : formatCountdown(ms)}
      </span>
      <span className="sr-only" aria-live="polite">
        {label}. {spoken}
      </span>
    </span>
  );
}

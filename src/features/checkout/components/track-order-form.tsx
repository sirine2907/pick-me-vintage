"use client";

import { CheckIcon, SearchIcon } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, ORDER_STEPS } from "../status";
import { type TrackedOrder, trackOrder } from "../track";

const dateFormat = new Intl.DateTimeFormat("fr-TN", { day: "numeric", month: "long" });

const STEP_LABELS = {
  PLACED: "Reçue",
  CONFIRMED: "Confirmée",
  SHIPPED: "Chez le livreur",
  DELIVERED: "Livrée",
} as const;

export function TrackOrderForm({ defaultNumber }: { defaultNumber?: string }) {
  const [state, action, pending] = useActionState<ActionResult<TrackedOrder> | null, FormData>(
    (_prev, formData) =>
      trackOrder({ number: formData.get("number"), phone: formData.get("phone") }),
    null,
  );

  return (
    <div className="space-y-8">
      <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <Label htmlFor="track-number" className="mb-1.5">
            Numéro de commande
          </Label>
          <Input
            id="track-number"
            name="number"
            required
            defaultValue={defaultNumber}
            placeholder="PMV-XXXXXX"
            className="h-11 bg-background uppercase"
          />
        </div>
        <div>
          <Label htmlFor="track-phone" className="mb-1.5">
            Téléphone
          </Label>
          <Input
            id="track-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            placeholder="22 123 456"
            className="h-11 bg-background"
          />
        </div>
        <Button type="submit" size="lg" disabled={pending}>
          <SearchIcon data-icon="inline-start" />
          {pending ? "Recherche…" : "Suivre"}
        </Button>
      </form>

      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state?.ok && state.data && <TrackedOrderCard order={state.data} />}
    </div>
  );
}

function TrackedOrderCard({ order }: { order: TrackedOrder }) {
  const stopped = order.status === "CANCELLED" || order.status === "RETURNED";
  const reached = ORDER_STEPS.indexOf(order.status);
  const dates: Record<string, string | null> = {
    PLACED: order.createdAt,
    CONFIRMED: order.confirmedAt,
    SHIPPED: order.shippedAt,
    DELIVERED: order.deliveredAt,
  };

  return (
    <section
      aria-live="polite"
      className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border sm:p-8"
      data-testid="tracked-order"
    >
      <p className="eyebrow">Commande {order.number}</p>
      <h2 className="mt-2 text-3xl">{ORDER_STATUS_LABELS[order.status]}</h2>

      {stopped ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Cette commande a été {order.status === "CANCELLED" ? "annulée" : "retournée"}. Une
          question ? Contactez-nous.
        </p>
      ) : (
        <ol className="mt-6 grid gap-4 sm:grid-cols-4">
          {ORDER_STEPS.map((step, index) => {
            const done = index <= reached;
            const date = dates[step];
            return (
              <li key={step} className="flex items-center gap-3 sm:flex-col sm:items-start">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    done ? "bg-ink text-cream" : "bg-muted text-muted-foreground",
                  )}
                  aria-hidden="true"
                >
                  {done ? <CheckIcon className="size-4" /> : index + 1}
                </span>
                <span className="text-sm">
                  <span className={cn("block", done ? "font-medium" : "text-muted-foreground")}>
                    {STEP_LABELS[step as keyof typeof STEP_LABELS]}
                    <span className="sr-only">{done ? " (fait)" : " (à venir)"}</span>
                  </span>
                  {done && date && (
                    <span className="text-xs text-muted-foreground">
                      {dateFormat.format(new Date(date))}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <ul className="mt-8 divide-y divide-border border-y border-border text-sm">
        {order.items.map((item) => (
          <li key={item.title} className="flex justify-between gap-4 py-3">
            <span>{item.title}</span>
            <span>{formatPrice(item.priceMillimes)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between font-semibold">
        <span>{order.status === "DELIVERED" ? "Payé" : "À payer à la livraison"}</span>
        <span>{formatPrice(order.totalMillimes)}</span>
      </p>
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_STATUS } from "@/features/checkout/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { changeOrderStatus, saveOrderNote } from "./actions";

/** Buttons that move an order forward. Cancelling and returns ask first. */
export function OrderStatusButtons({
  orderId,
  number,
  next,
}: {
  orderId: string;
  number: string;
  next: OrderStatus[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const move = (to: OrderStatus) =>
    startTransition(async () => {
      const result = await changeOrderStatus({ orderId, to });
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap gap-2">
      {next.map((to) =>
        to === "CANCELLED" || to === "RETURNED" ? (
          <AlertDialog key={to}>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" disabled={pending}>
                {ADMIN_STATUS[to].action}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {to === "CANCELLED" ? `Annuler la commande ${number} ?` : `Retour de ${number} ?`}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Les pièces de cette commande seront remises en vente sur le site.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Non, garder</AlertDialogCancel>
                <AlertDialogAction onClick={() => move(to)}>Oui</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <Button key={to} size="sm" disabled={pending} onClick={() => move(to)}>
            {ADMIN_STATUS[to].action}
          </Button>
        ),
      )}
    </div>
  );
}

export function OrderNote({ orderId, initial }: { orderId: string; initial: string }) {
  const [note, setNote] = useState(initial);
  const [pending, startTransition] = useTransition();
  const dirty = note !== initial;

  return (
    <div className="space-y-2">
      <Textarea
        aria-label="Note interne"
        rows={2}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Note interne : n° de suivi, appel manqué…"
        className="bg-background text-sm"
      />
      {dirty && (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await saveOrderNote({ orderId, note });
              if (result.ok) toast.success(result.message);
              else toast.error(result.error);
            })
          }
        >
          {pending ? "Enregistrement…" : "Enregistrer la note"}
        </Button>
      )}
    </div>
  );
}

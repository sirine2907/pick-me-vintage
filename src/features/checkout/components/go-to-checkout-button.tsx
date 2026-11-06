"use client";

import { ArrowRightIcon } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { goToCheckout } from "../actions";

export function GoToCheckoutButton() {
  const [state, action, pending] = useActionState<ActionResult | null>(() => goToCheckout(), null);

  return (
    <form action={action} className="space-y-3">
      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={pending}
        data-testid="checkout-button"
      >
        {pending ? "Un instant…" : "Passer la commande"}
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Paiement en espèces à la livraison, partout en Tunisie.
      </p>
    </form>
  );
}

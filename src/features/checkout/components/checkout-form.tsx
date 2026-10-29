"use client";

import { LockIcon } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ActionResult } from "@/lib/action-result";
import { startCheckout } from "../actions";

export type SavedAddress = { id: string; label: string; isDefault: boolean };

export function CheckoutForm({
  addresses,
  providerName,
}: {
  addresses: SavedAddress[];
  providerName: "stripe" | "mock";
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    (_prev, formData) => startCheckout(formData),
    null,
  );
  const defaultAddress = addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id;

  return (
    <form action={action} className="space-y-4">
      {addresses.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Ship to</legend>
          <RadioGroup name="addressId" defaultValue={defaultAddress} className="gap-2">
            {addresses.map((address) => (
              <Label
                key={address.id}
                htmlFor={`address-${address.id}`}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm font-normal has-[[data-state=checked]]:border-ink"
              >
                <RadioGroupItem
                  id={`address-${address.id}`}
                  value={address.id}
                  className="mt-0.5"
                />
                <span>{address.label}</span>
              </Label>
            ))}
            <Label
              htmlFor="address-new"
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm font-normal has-[[data-state=checked]]:border-ink"
            >
              <RadioGroupItem id="address-new" value="" className="mt-0.5" />
              <span>Enter a new address at checkout</span>
            </Label>
          </RadioGroup>
        </fieldset>
      )}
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
        <LockIcon data-icon="inline-start" />
        {pending ? "Opening secure checkout…" : "Checkout securely"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {providerName === "stripe"
          ? "Payments are processed by Stripe (test mode). Use card 4242 4242 4242 4242."
          : "Demo mode: a simulated test checkout, no real payment is taken."}
      </p>
    </form>
  );
}

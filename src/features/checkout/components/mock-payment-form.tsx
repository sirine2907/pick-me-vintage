"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCardIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addressSchema, COUNTRIES } from "@/features/account/schemas";
import { completeMockCheckout } from "../actions";

const schema = z.object({
  email: z.email("Enter an email for the receipt"),
  address: addressSchema.pick({
    name: true,
    line1: true,
    line2: true,
    city: true,
    region: true,
    postalCode: true,
    country: true,
  }),
});

type Values = z.input<typeof schema>;

export function MockPaymentForm({
  sessionId,
  totalLabel,
  defaults,
  collectShipping,
}: {
  sessionId: string;
  totalLabel: string;
  defaults: Values;
  collectShipping: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  const field = (name: keyof Values["address"], label: string, autoComplete: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        autoComplete={autoComplete}
        aria-invalid={errors.address?.[name] ? true : undefined}
        {...register(`address.${name}`)}
      />
      {errors.address?.[name] && (
        <p className="text-xs text-destructive">{errors.address[name]?.message}</p>
      )}
    </div>
  );

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit((values) =>
        startTransition(async () => {
          setError(null);
          const result = await completeMockCheckout({ sessionId, ...values });
          if (result && !result.ok) setError(result.error);
        }),
      )}
    >
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <fieldset className={collectShipping ? "space-y-3" : "hidden"}>
        <legend className="mb-2 text-sm font-medium">Shipping address</legend>
        {field("name", "Full name", "name")}
        {field("line1", "Address", "address-line1")}
        {field("line2", "Apartment, suite (optional)", "address-line2")}
        <div className="grid grid-cols-2 gap-3">
          {field("city", "City", "address-level2")}
          {field("postalCode", "Postal code", "postal-code")}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("region", "State / region", "address-level1")}
          <div className="space-y-1.5">
            <Label htmlFor="country">Country</Label>
            <select
              id="country"
              autoComplete="country"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              {...register("address.country")}
            >
              {Object.entries(COUNTRIES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="card">Card (test)</Label>
        <div className="relative">
          <CreditCardIcon
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input id="card" readOnly value="4242 4242 4242 4242   12/34   123" className="pl-9" />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending} data-testid="mock-pay">
        {pending ? "Processing…" : `Pay ${totalLabel}`}
      </Button>
    </form>
  );
}

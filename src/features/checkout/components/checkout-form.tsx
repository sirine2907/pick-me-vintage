"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BanknoteIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GOVERNORATES } from "@/features/account/schemas";
import { submitOrder } from "../actions";
import { checkoutSchema } from "../schemas";

type Values = z.input<typeof checkoutSchema>;
type Output = z.output<typeof checkoutSchema>;

export const emptyCheckout: Values = {
  name: "",
  phone: "",
  governorate: "" as Values["governorate"],
  city: "",
  line1: "",
  line2: "",
  postalCode: "",
  email: "",
  note: "",
};

export function CheckoutForm({
  defaultValues,
  totalLabel,
}: {
  defaultValues?: Partial<Values>;
  totalLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors },
  } = useForm<Values, unknown, Output>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { ...emptyCheckout, ...defaultValues },
  });

  const errorFor = (name: FieldPath<Values>) => errors[name as keyof Values]?.message;

  const field = (
    name: FieldPath<Values>,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
    className?: string,
  ) => (
    <div className={className}>
      <Label htmlFor={`co-${name}`} className="mb-1.5">
        {label}
      </Label>
      <Input
        id={`co-${name}`}
        className="h-11 bg-background"
        aria-invalid={errorFor(name) ? true : undefined}
        aria-describedby={errorFor(name) ? `co-${name}-error` : undefined}
        {...props}
        {...register(name)}
      />
      {errorFor(name) && (
        <p id={`co-${name}-error`} className="mt-1 text-xs text-destructive">
          {errorFor(name)}
        </p>
      )}
    </div>
  );

  return (
    <form
      noValidate
      className="grid grid-cols-2 gap-4"
      data-testid="checkout-form"
      onSubmit={handleSubmit(() =>
        startTransition(async () => {
          setFormError(null);
          // Send what was typed, not the parsed values: the server parses it
          // again with the same schema (an empty email is "" here but null
          // after parsing, and the schema only accepts "").
          // On success the action redirects to the confirmation page.
          const result = await submitOrder(getValues());
          if (result && !result.ok) {
            for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
              setError(key as keyof Values, { message: messages?.[0] });
            }
            setFormError(result.error);
          }
        }),
      )}
    >
      {field("name", "Nom et prénom", { autoComplete: "name" }, "col-span-2")}
      {field(
        "phone",
        "Téléphone",
        { type: "tel", autoComplete: "tel-national", inputMode: "tel", placeholder: "22 123 456" },
        "col-span-2 sm:col-span-1",
      )}
      <div className="col-span-2 sm:col-span-1">
        <Label htmlFor="co-governorate" className="mb-1.5">
          Gouvernorat
        </Label>
        <select
          id="co-governorate"
          autoComplete="address-level1"
          className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
          aria-invalid={errors.governorate ? true : undefined}
          aria-describedby={errors.governorate ? "co-governorate-error" : undefined}
          {...register("governorate")}
        >
          <option value="" disabled>
            Choisir…
          </option>
          {GOVERNORATES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {errors.governorate && (
          <p id="co-governorate-error" className="mt-1 text-xs text-destructive">
            {errors.governorate.message}
          </p>
        )}
      </div>
      {field(
        "city",
        "Ville / délégation",
        { autoComplete: "address-level2" },
        "col-span-2 sm:col-span-1",
      )}
      {field(
        "postalCode",
        "Code postal (facultatif)",
        { autoComplete: "postal-code", inputMode: "numeric" },
        "col-span-2 sm:col-span-1",
      )}
      {field(
        "line1",
        "Adresse",
        { autoComplete: "address-line1", placeholder: "Rue, numéro, quartier" },
        "col-span-2",
      )}
      {field(
        "line2",
        "Complément (facultatif)",
        { autoComplete: "address-line2", placeholder: "Immeuble, étage, repère…" },
        "col-span-2",
      )}
      {field(
        "email",
        "Email (facultatif, pour recevoir le récapitulatif)",
        { type: "email", autoComplete: "email" },
        "col-span-2",
      )}
      <div className="col-span-2">
        <Label htmlFor="co-note" className="mb-1.5">
          Un message pour nous ? (facultatif)
        </Label>
        <Textarea
          id="co-note"
          rows={3}
          className="bg-background"
          placeholder="Ex. : appelez-moi après 18h"
          {...register("note")}
        />
        {errors.note && <p className="mt-1 text-xs text-destructive">{errors.note.message}</p>}
      </div>

      {formError && (
        <p
          role="alert"
          className="col-span-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
        >
          {formError}
        </p>
      )}
      <div className="col-span-2 rounded-2xl bg-sand/60 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <BanknoteIcon className="size-4" aria-hidden="true" /> Paiement à la livraison
        </p>
        <p className="mt-1 text-muted-foreground">
          Vous payez en espèces au livreur quand vous recevez votre colis. Nous vous appelons avant
          l&apos;envoi pour confirmer la commande.
        </p>
      </div>
      <Button
        type="submit"
        size="lg"
        className="col-span-2"
        disabled={pending}
        data-testid="place-order-button"
      >
        {pending ? "Envoi de la commande…" : `Confirmer la commande · ${totalLabel}`}
      </Button>
    </form>
  );
}

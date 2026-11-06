"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAddress, saveAddress, setDefaultAddress } from "./actions";
import { GOVERNORATES, addressSchema } from "./schemas";

type Input = z.input<typeof addressSchema>;
type Output = z.output<typeof addressSchema>;

const empty: Input = {
  name: "",
  phone: "",
  governorate: "" as Input["governorate"],
  city: "",
  line1: "",
  line2: "",
  postalCode: "",
  isDefault: false,
};

export function AddAddressDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<Input, unknown, Output>({
    resolver: zodResolver(addressSchema),
    defaultValues: empty,
  });

  const field = (
    name: FieldPath<Input>,
    label: string,
    autoComplete: string,
    className?: string,
  ) => (
    <div className={className}>
      <Label htmlFor={`addr-${name}`} className="mb-1.5">
        {label}
      </Label>
      <Input
        id={`addr-${name}`}
        autoComplete={autoComplete}
        aria-invalid={errors[name as keyof Input] ? true : undefined}
        {...register(name)}
      />
      {errors[name as keyof Input] && (
        <p className="mt-1 text-xs text-destructive">{errors[name as keyof Input]?.message}</p>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon data-icon="inline-start" /> Ajouter une adresse
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-background sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Nouvelle adresse</DialogTitle>
          <DialogDescription>Elle sera remplie automatiquement à la commande.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid grid-cols-2 gap-4"
          onSubmit={handleSubmit((values) =>
            startTransition(async () => {
              const result = await saveAddress(values);
              if (!result.ok) {
                for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
                  setError(key as keyof Input, { message: messages?.[0] });
                }
                toast.error(result.error);
                return;
              }
              toast.success(result.message);
              reset(empty);
              setOpen(false);
              router.refresh();
            }),
          )}
        >
          {field("name", "Nom et prénom", "name", "col-span-2")}
          {field("phone", "Téléphone", "tel-national", "col-span-2")}
          <div className="col-span-2">
            <Label htmlFor="addr-governorate" className="mb-1.5">
              Gouvernorat
            </Label>
            <select
              id="addr-governorate"
              autoComplete="address-level1"
              className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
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
              <p className="mt-1 text-xs text-destructive">{errors.governorate.message}</p>
            )}
          </div>
          {field("city", "Ville / délégation", "address-level2")}
          {field("postalCode", "Code postal (facultatif)", "postal-code")}
          {field("line1", "Adresse", "address-line1", "col-span-2")}
          {field("line2", "Complément (facultatif)", "address-line2", "col-span-2")}
          <div className="col-span-2 flex items-center gap-3">
            <Checkbox
              id="addr-default"
              checked={watch("isDefault")}
              onCheckedChange={(v) => setValue("isDefault", v === true)}
            />
            <Label htmlFor="addr-default" className="font-normal">
              Utiliser comme adresse par défaut
            </Label>
          </div>
          <Button type="submit" className="col-span-2" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer l'adresse"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddressActions({ id, isDefault }: { id: string; isDefault: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (
    action: (id: string) => Promise<{ ok: boolean; message?: string; error?: string }>,
  ) =>
    startTransition(async () => {
      const result = await action(id);
      if (result.ok) toast(result.message);
      else toast.error(result.error);
      router.refresh();
    });
  return (
    <div className="flex gap-4 text-sm">
      {!isDefault && (
        <button
          type="button"
          className="link-hand"
          disabled={pending}
          onClick={() => run(setDefaultAddress)}
        >
          Par défaut
        </button>
      )}
      <button
        type="button"
        className="link-hand text-destructive"
        disabled={pending}
        onClick={() => run(deleteAddress)}
      >
        Supprimer
      </button>
    </div>
  );
}

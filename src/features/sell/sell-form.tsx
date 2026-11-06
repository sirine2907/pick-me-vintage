"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlusIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONDITION_LABELS, CONDITIONS, ERA_LABELS, ERAS } from "@/features/catalog/constants";
import { cn } from "@/lib/utils";
import { submitSellRequest } from "./actions";
import { MAX_SELL_PHOTOS, SELL_CATEGORIES, sellRequestSchema } from "./schemas";

type Input = z.input<typeof sellRequestSchema>;

const selectClass =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm aria-invalid:border-destructive";

export function SellForm({
  defaultName = "",
  signedIn,
}: {
  defaultName?: string;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Each picked photo keeps its object URL so previews need no effect.
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    reset,
    formState: { errors },
  } = useForm<Input>({
    resolver: zodResolver(sellRequestSchema),
    defaultValues: {
      contactName: defaultName,
      phone: "",
      title: "",
      brand: "",
      size: "",
      description: "",
      era: "",
      askingPrice: "",
    },
  });

  const removePhoto = (index: number) =>
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].url);
      return current.filter((_, i) => i !== index);
    });

  const err = (name: FieldPath<Input>) => errors[name as keyof Input]?.message;
  const field = (
    name: FieldPath<Input>,
    label: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <div>
      <Label htmlFor={`sell-${name}`} className="mb-1.5">
        {label}
      </Label>
      <Input
        id={`sell-${name}`}
        className="h-11 rounded-xl bg-background"
        aria-invalid={err(name) ? true : undefined}
        aria-describedby={err(name) ? `sell-${name}-error` : undefined}
        {...props}
        {...register(name)}
      />
      {err(name) && (
        <p id={`sell-${name}-error`} className="mt-1 text-xs text-destructive">
          {err(name)}
        </p>
      )}
    </div>
  );

  if (done) {
    return (
      <div role="status" className="rounded-3xl bg-sage/30 p-8 text-center">
        <h2 className="text-3xl">Merci, c&apos;est bien reçu.</h2>
        <p className="mt-2 text-muted-foreground">
          On regarde chaque pièce à la main et on vous rappelle sous 3 jours avec une offre.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => setDone(false)} variant="outline">
            Envoyer une autre pièce
          </Button>
          {signedIn && (
            <Button onClick={() => router.push("/account/sell-requests")}>Mes propositions</Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-5 sm:grid-cols-2"
      onSubmit={handleSubmit(() => {
        // The raw form values: the server parses them again (and turns the
        // price in dinars into millimes), so it must not get parsed values.
        const values = getValues();
        if (photos.length === 0) {
          setPhotoError(
            "Ajoutez au moins une photo : le devant et les défauts sont les plus utiles.",
          );
          return;
        }
        startTransition(async () => {
          const formData = new FormData();
          for (const [key, value] of Object.entries(values)) formData.set(key, String(value ?? ""));
          photos.forEach((photo) => formData.append("photos", photo.file));
          const result = await submitSellRequest(formData);
          if (!result.ok) {
            for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
              if (key === "photos") setPhotoError(messages?.[0] ?? result.error);
              else setError(key as keyof Input, { message: messages?.[0] });
            }
            toast.error(result.error);
            return;
          }
          reset({ contactName: values.contactName });
          setPhotos([]);
          setDone(true);
        });
      })}
    >
      {field("contactName", "Votre nom", { autoComplete: "name" })}
      {field("phone", "Téléphone", {
        type: "tel",
        inputMode: "tel",
        autoComplete: "tel-national",
        placeholder: "22 123 456",
      })}
      <div className="sm:col-span-2">
        {field("title", "C'est quoi ?", { placeholder: "Veste en jean Levi's années 90" })}
      </div>
      {field("brand", "Marque", { placeholder: "Sans marque, c'est ok" })}
      {field("size", "Taille sur l'étiquette", { placeholder: "M / 38" })}
      <div>
        <Label htmlFor="sell-category" className="mb-1.5">
          Catégorie
        </Label>
        <select
          id="sell-category"
          className={selectClass}
          aria-invalid={errors.category ? true : undefined}
          {...register("category")}
        >
          <option value="">Choisir…</option>
          {SELL_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1 text-xs text-destructive">{errors.category.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="sell-condition" className="mb-1.5">
          État
        </Label>
        <select
          id="sell-condition"
          className={selectClass}
          aria-invalid={errors.condition ? true : undefined}
          {...register("condition")}
        >
          <option value="">Choisir…</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {CONDITION_LABELS[c]}
            </option>
          ))}
        </select>
        {errors.condition && (
          <p className="mt-1 text-xs text-destructive">{errors.condition.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="sell-era" className="mb-1.5">
          Époque (si vous savez)
        </Label>
        <select id="sell-era" className={selectClass} {...register("era")}>
          <option value="">Je ne sais pas</option>
          {ERAS.map((e) => (
            <option key={e} value={e}>
              {ERA_LABELS[e]}
            </option>
          ))}
        </select>
      </div>
      {field("askingPrice", "Prix espéré (DT, facultatif)", {
        inputMode: "decimal",
        placeholder: "40",
      })}
      <div className="sm:col-span-2">
        <Label htmlFor="sell-description" className="mb-1.5">
          Parlez-nous d&apos;elle
        </Label>
        <Textarea
          id="sell-description"
          rows={5}
          className="rounded-xl bg-background"
          placeholder="D'où elle vient, comment elle taille, ses défauts (on aime l'honnêteté)."
          aria-invalid={errors.description ? true : undefined}
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="sm:col-span-2">
        <p className="mb-1.5 text-sm font-medium" id="photos-label">
          Photos <span className="font-normal text-muted-foreground">({MAX_SELL_PHOTOS} max.)</span>
        </p>
        <ul className="flex flex-wrap gap-3" aria-labelledby="photos-label">
          {photos.map(({ url }, i) => (
            <li key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
              <img
                src={url}
                alt={`Aperçu de la photo ${i + 1}`}
                className="size-24 rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-cream"
                aria-label={`Retirer la photo ${i + 1}`}
              >
                <XIcon className="size-3.5" />
              </button>
            </li>
          ))}
          {photos.length < MAX_SELL_PHOTOS && (
            <li>
              <label
                className={cn(
                  "grid size-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-border text-muted-foreground transition focus-within:outline-2 focus-within:outline-ring hover:border-ink/40",
                  photoError && "border-destructive",
                )}
              >
                <ImagePlusIcon className="size-6" aria-hidden="true" />
                <span className="sr-only">Ajouter des photos</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="sr-only"
                  data-testid="sell-photos"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []);
                    setPhotoError(null);
                    setPhotos((p) =>
                      [
                        ...p,
                        ...picked.map((file) => ({ file, url: URL.createObjectURL(file) })),
                      ].slice(0, MAX_SELL_PHOTOS),
                    );
                    e.target.value = "";
                  }}
                />
              </label>
            </li>
          )}
        </ul>
        {photoError && <p className="mt-2 text-xs text-destructive">{photoError}</p>}
      </div>

      <Button type="submit" size="lg" className="sm:col-span-2" disabled={pending}>
        {pending ? "Envoi…" : "Envoyer"}
      </Button>
    </form>
  );
}

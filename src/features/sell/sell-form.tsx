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

export function SellForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Each picked photo keeps its object URL so previews need no effect.
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<Input>({
    resolver: zodResolver(sellRequestSchema),
    defaultValues: { title: "", brand: "", size: "", description: "", era: "", askingPrice: "" },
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
        <h2 className="text-3xl">Thank you, it&apos;s with us.</h2>
        <p className="mt-2 text-muted-foreground">
          We review every piece by hand and reply within 3 working days. You can follow along in
          your account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => setDone(false)} variant="outline">
            Send another piece
          </Button>
          <Button onClick={() => router.push("/account/sell-requests")}>See my requests</Button>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-5 sm:grid-cols-2"
      onSubmit={handleSubmit((values) => {
        if (photos.length === 0) {
          setPhotoError("Add at least one photo, front and any flaws are most helpful.");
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
          reset();
          setPhotos([]);
          setDone(true);
        });
      })}
    >
      <div className="sm:col-span-2">
        {field("title", "What is it?", { placeholder: "Hand-knit Aran jumper" })}
      </div>
      {field("brand", "Brand", { placeholder: "Unbranded is fine" })}
      {field("size", "Size on the label", { placeholder: "UK 12 / M" })}
      <div>
        <Label htmlFor="sell-category" className="mb-1.5">
          Category
        </Label>
        <select
          id="sell-category"
          className={selectClass}
          aria-invalid={errors.category ? true : undefined}
          {...register("category")}
        >
          <option value="">Choose…</option>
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
          Condition
        </Label>
        <select
          id="sell-condition"
          className={selectClass}
          aria-invalid={errors.condition ? true : undefined}
          {...register("condition")}
        >
          <option value="">Choose…</option>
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
          Era (if you know)
        </Label>
        <select id="sell-era" className={selectClass} {...register("era")}>
          <option value="">Not sure</option>
          {ERAS.map((e) => (
            <option key={e} value={e}>
              {ERA_LABELS[e]}
            </option>
          ))}
        </select>
      </div>
      {field("askingPrice", "Hoping for (USD, optional)", {
        inputMode: "decimal",
        placeholder: "60",
      })}
      <div className="sm:col-span-2">
        <Label htmlFor="sell-description" className="mb-1.5">
          Tell us about it
        </Label>
        <Textarea
          id="sell-description"
          rows={5}
          className="rounded-xl bg-background"
          placeholder="Where it's from, how it fits, any flaws (we love honesty)."
          aria-invalid={errors.description ? true : undefined}
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="sm:col-span-2">
        <p className="mb-1.5 text-sm font-medium" id="photos-label">
          Photos{" "}
          <span className="font-normal text-muted-foreground">(up to {MAX_SELL_PHOTOS})</span>
        </p>
        <ul className="flex flex-wrap gap-3" aria-labelledby="photos-label">
          {photos.map(({ url }, i) => (
            <li key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
              <img
                src={url}
                alt={`Photo ${i + 1} preview`}
                className="size-24 rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-cream"
                aria-label={`Remove photo ${i + 1}`}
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
                <span className="sr-only">Add photos</span>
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
        {pending ? "Sending…" : "Send it to us"}
      </Button>
    </form>
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ImagePlusIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type FieldPath, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  COLOR_LABELS,
  COLOR_NAMES,
  CONDITION_LABELS,
  CONDITIONS,
  ERA_LABELS,
  ERAS,
  SIZES,
} from "@/features/catalog/constants";
import { cn } from "@/lib/utils";
import { saveProduct } from "./actions";
import {
  PRODUCT_STATUSES,
  PRODUCT_STATUS_LABELS,
  type ProductFormInput,
  type ProductFormValues,
  productFormSchema,
} from "./schema";

export type ExistingImage = { id: string; url: string; alt: string };
type Option = { id: string; name: string };

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm aria-invalid:border-destructive";

const DEFAULT_MEASUREMENTS: Record<string, string[]> = {
  denim: ["Taille", "Hanches", "Montant", "Entrejambe", "Bas de jambe"],
  skirts: ["Taille", "Hanches", "Longueur"],
  dresses: ["Aisselle à aisselle", "Taille", "Hanches", "Longueur"],
  bags: ["Largeur", "Hauteur", "Profondeur", "Hauteur d'anse"],
  shoes: ["Longueur semelle", "Hauteur de talon"],
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-4 font-sans text-base font-semibold" aria-hidden="true">
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function ProductForm({
  productId,
  defaultValues,
  existingImages = [],
  categories,
  drops,
  edits,
}: {
  productId?: string;
  defaultValues: ProductFormInput;
  existingImages?: ExistingImage[];
  categories: (Option & { slug: string })[];
  drops: Option[];
  edits: Option[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [kept, setKept] = useState(existingImages);
  const [added, setAdded] = useState<{ file: File; url: string }[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);

  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });
  const {
    register,
    handleSubmit,
    control,
    setError,
    getValues,
    formState: { errors },
  } = form;
  const measurements = useFieldArray({ control, name: "measurements" });

  const fieldError = (name: FieldPath<ProductFormInput>) => {
    const parts = name.split(".");
    let node: unknown = errors;
    for (const part of parts) node = (node as Record<string, unknown> | undefined)?.[part];
    return (node as { message?: string } | undefined)?.message;
  };

  const text = (
    name: FieldPath<ProductFormInput>,
    label: string,
    props: React.ComponentProps<"input"> & { wide?: boolean } = {},
  ) => {
    const { wide, ...rest } = props;
    const error = fieldError(name);
    return (
      <div className={cn(wide && "sm:col-span-2")}>
        <Label htmlFor={`p-${name}`} className="mb-1.5">
          {label}
        </Label>
        <Input
          id={`p-${name}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `p-${name}-error` : undefined}
          {...rest}
          {...register(name)}
        />
        {error && (
          <p id={`p-${name}-error`} className="mt-1 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  };

  const select = (
    name: FieldPath<ProductFormInput>,
    label: string,
    options: { value: string; label: string }[],
    placeholder?: string,
  ) => {
    const error = fieldError(name);
    return (
      <div>
        <Label htmlFor={`p-${name}`} className="mb-1.5">
          {label}
        </Label>
        <select
          id={`p-${name}`}
          className={selectClass}
          aria-invalid={error ? true : undefined}
          {...register(name)}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    );
  };

  const move = (index: number, delta: number) =>
    setKept((images) => {
      const next = [...images];
      const target = index + delta;
      if (target < 0 || target >= next.length) return images;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const onSubmit = handleSubmit((values) => {
    if (kept.length + added.length === 0) {
      setImageError("Ajoutez au moins une photo.");
      return;
    }
    startTransition(async () => {
      const formData = new FormData();
      formData.set(
        "payload",
        JSON.stringify({ id: productId, values, keep: kept.map(({ id, alt }) => ({ id, alt })) }),
      );
      added.forEach(({ file }) => formData.append("images", file));
      const result = await saveProduct(formData);
      if (!result.ok) {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          const field = key.replace(/^values\./, "") as FieldPath<ProductFormInput>;
          setError(field, { message: messages?.[0] });
        }
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.push("/admin/products");
      router.refresh();
    });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Section title="L'essentiel">
          {text("title", "Titre", { wide: true, placeholder: "Jean flare taille haute délavé" })}
          {text("brand", "Marque", { placeholder: "Levi's" })}
          {select(
            "categoryId",
            "Catégorie",
            categories.map((c) => ({ value: c.id, label: c.name })),
            "Choisir…",
          )}
          <div className="sm:col-span-2">
            <Label htmlFor="p-description" className="mb-1.5">
              Description
            </Label>
            <Textarea
              id="p-description"
              rows={5}
              aria-invalid={errors.description ? true : undefined}
              {...register("description")}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>
          {text("slug", "URL slug (optional)", {
            wide: true,
            placeholder: "generated from the title",
          })}
        </Section>

        <Section title="Détails">
          {select(
            "size",
            "Taille",
            SIZES.map((s) => ({ value: s, label: /^\d+$/.test(s) ? `EU ${s}` : s })),
            "Choisir…",
          )}
          {text("sizeNote", "Précision taille", {
            placeholder: "Étiquette 40, taille comme un S/M",
          })}
          {select(
            "era",
            "Époque",
            ERAS.map((e) => ({ value: e, label: ERA_LABELS[e] })),
            "Choisir…",
          )}
          {select(
            "color",
            "Couleur",
            COLOR_NAMES.map((c) => ({ value: c, label: COLOR_LABELS[c] })),
            "Choisir…",
          )}
          {text("fabric", "Matière", { wide: true, placeholder: "Denim 100 % coton" })}
        </Section>

        <Section title="État">
          {select(
            "condition",
            "Note d'état",
            CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] })),
            "Choisir…",
          )}
          <div className="sm:col-span-2">
            <Label htmlFor="p-conditionNotes" className="mb-1.5">
              Défauts et remarques
            </Label>
            <Textarea
              id="p-conditionNotes"
              rows={3}
              placeholder="Soyez honnête : petites taches, reprises, couleur passée…"
              {...register("conditionNotes")}
            />
          </div>
        </Section>

        <fieldset className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
          <legend className="sr-only">Mesures</legend>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-base font-semibold" aria-hidden="true">
              Mesures (cm, à plat)
            </h2>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const category = categories.find((c) => c.id === getValues("categoryId"));
                  const labels = DEFAULT_MEASUREMENTS[category?.slug ?? ""] ?? [
                    "Aisselle à aisselle",
                    "Longueur",
                    "Manche",
                  ];
                  measurements.replace(
                    labels.map((label) => ({ label, cm: "" as unknown as number })),
                  );
                }}
              >
                Modèle de mesures
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => measurements.append({ label: "", cm: "" as unknown as number })}
              >
                <PlusIcon data-icon="inline-start" /> Ajouter
              </Button>
            </div>
          </div>
          {measurements.fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Pas encore de mesures. Les clientes en ont besoin !
            </p>
          )}
          <ul className="space-y-2">
            {measurements.fields.map((field, index) => (
              <li key={field.id} className="flex items-start gap-2">
                <div className="flex-1">
                  <Label htmlFor={`m-label-${index}`} className="sr-only">
                    Mesure {index + 1}, nom
                  </Label>
                  <Input
                    id={`m-label-${index}`}
                    placeholder="Aisselle à aisselle"
                    {...register(`measurements.${index}.label`)}
                  />
                  {errors.measurements?.[index]?.label && (
                    <p className="mt-1 text-xs text-destructive">
                      {errors.measurements[index]?.label?.message}
                    </p>
                  )}
                </div>
                <div className="w-28">
                  <Label htmlFor={`m-cm-${index}`} className="sr-only">
                    Mesure {index + 1}, en centimètres
                  </Label>
                  <Input
                    id={`m-cm-${index}`}
                    inputMode="decimal"
                    placeholder="cm"
                    {...register(`measurements.${index}.cm`)}
                  />
                  {errors.measurements?.[index]?.cm && (
                    <p className="mt-1 text-xs text-destructive">
                      {errors.measurements[index]?.cm?.message}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => measurements.remove(index)}
                  aria-label={`Retirer la mesure ${index + 1}`}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
        </fieldset>
      </div>

      <div className="space-y-6">
        <fieldset className="rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
          <legend className="sr-only">Photos</legend>
          <h2 className="mb-4 font-sans text-base font-semibold" aria-hidden="true">
            Photos
          </h2>
          <ul className="grid grid-cols-3 gap-2">
            {kept.map((image, i) => (
              <li
                key={image.id}
                className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-sand"
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    className="grid size-7 place-items-center rounded-full bg-paper/90"
                    aria-label={`Avancer la photo ${i + 1}`}
                  >
                    <ArrowLeftIcon className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    className="grid size-7 place-items-center rounded-full bg-paper/90"
                    aria-label={`Reculer la photo ${i + 1}`}
                  >
                    <ArrowRightIcon className="size-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setKept((k) => k.filter((x) => x.id !== image.id))}
                  className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-ink text-cream"
                  aria-label={`Retirer la photo ${i + 1}`}
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              </li>
            ))}
            {added.map(({ url }, i) => (
              <li key={url} className="relative aspect-[4/5] overflow-hidden rounded-lg bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                <img src={url} alt={`Nouvelle photo ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setAdded((a) => {
                      URL.revokeObjectURL(a[i].url);
                      return a.filter((_, j) => j !== i);
                    })
                  }
                  className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-ink text-cream"
                  aria-label={`Retirer la nouvelle photo ${i + 1}`}
                >
                  <XIcon className="size-3.5" />
                </button>
              </li>
            ))}
            {kept.length + added.length < 8 && (
              <li>
                <label className="grid aspect-[4/5] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border text-muted-foreground focus-within:outline-2 focus-within:outline-ring hover:border-ink/40">
                  <ImagePlusIcon className="size-6" aria-hidden="true" />
                  <span className="sr-only">Ajouter des photos</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    data-testid="product-images"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      setImageError(null);
                      setAdded((a) => [
                        ...a,
                        ...files.map((file) => ({ file, url: URL.createObjectURL(file) })),
                      ]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </li>
            )}
          </ul>
          {imageError && <p className="mt-2 text-xs text-destructive">{imageError}</p>}
          <p className="mt-3 text-xs text-muted-foreground">
            La première photo sert de couverture. Devant, dos, étiquette et défauts, c&apos;est
            l&apos;idéal.
          </p>
        </fieldset>

        <fieldset className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
          <legend className="sr-only">Prix et visibilité</legend>
          <h2 className="font-sans text-base font-semibold" aria-hidden="true">
            Prix &amp; visibilité
          </h2>
          {text("price", "Prix (DT)", { inputMode: "decimal", placeholder: "45" })}
          {select(
            "status",
            "Statut",
            PRODUCT_STATUSES.map((s) => ({
              value: s,
              label: PRODUCT_STATUS_LABELS[s],
            })),
          )}
          {select(
            "dropId",
            "Drop",
            drops.map((d) => ({ value: d.id, label: d.name })),
            "Hors drop",
          )}
          <div>
            <p className="mb-2 text-sm font-medium">Sélections</p>
            <div className="space-y-2">
              {edits.map((edit) => (
                <label key={edit.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    value={edit.id}
                    className="size-4 accent-[var(--ink)]"
                    {...register("editIds")}
                  />
                  {edit.name}
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Enregistrement…" : productId ? "Enregistrer" : "Mettre en ligne"}
        </Button>
      </div>
    </form>
  );
}

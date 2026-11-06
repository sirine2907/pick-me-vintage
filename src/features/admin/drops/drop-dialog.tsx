"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { deleteDrop, saveDrop } from "./actions";
import { DROP_TONES } from "./constants";

export type DropFormValues = {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  startsAt: string;
  endsAt: string;
  tone: (typeof DROP_TONES)[number];
  featured: boolean;
};

const empty: DropFormValues = {
  title: "",
  subtitle: "",
  description: "",
  startsAt: "",
  endsAt: "",
  tone: "terracotta",
  featured: false,
};

export function DropDialog({ drop }: { drop?: DropFormValues }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, startTransition] = useTransition();
  const values = drop ?? empty;

  const err = (name: string) =>
    errors[name]?.[0] && <p className="mt-1 text-xs text-destructive">{errors[name]?.[0]}</p>;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {drop ? (
          <Button variant="outline" size="sm">
            <PencilIcon data-icon="inline-start" /> Modifier
          </Button>
        ) : (
          <Button>
            <PlusIcon data-icon="inline-start" /> Nouveau drop
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-background sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            {drop ? "Modifier le drop" : "Nouveau drop"}
          </DialogTitle>
          <DialogDescription>
            Les pièces d&apos;un drop restent cachées jusqu&apos;à l&apos;ouverture.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-2 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const local = (key: string) => {
              const v = String(form.get(key) ?? "");
              return v ? new Date(v).toISOString() : "";
            };
            startTransition(async () => {
              const result = await saveDrop({
                id: drop?.id,
                title: form.get("title"),
                subtitle: form.get("subtitle"),
                description: form.get("description"),
                startsAt: local("startsAt"),
                endsAt: local("endsAt"),
                tone: form.get("tone"),
                featured: form.get("featured") === "on",
              });
              if (!result.ok) {
                setErrors(result.fieldErrors ?? {});
                toast.error(result.error);
                return;
              }
              toast.success(result.message);
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <div className="col-span-2">
            <Label htmlFor="d-title" className="mb-1.5">
              Titre
            </Label>
            <Input id="d-title" name="title" defaultValue={values.title} required />
            {err("title")}
          </div>
          <div className="col-span-2">
            <Label htmlFor="d-subtitle" className="mb-1.5">
              Sous-titre
            </Label>
            <Input id="d-subtitle" name="subtitle" defaultValue={values.subtitle} required />
            {err("subtitle")}
          </div>
          <div className="col-span-2">
            <Label htmlFor="d-description" className="mb-1.5">
              Description
            </Label>
            <Textarea
              id="d-description"
              name="description"
              defaultValue={values.description}
              rows={3}
              required
            />
            {err("description")}
          </div>
          <div>
            <Label htmlFor="d-starts" className="mb-1.5">
              Ouverture
            </Label>
            <Input
              id="d-starts"
              name="startsAt"
              type="datetime-local"
              defaultValue={values.startsAt}
              required
            />
            {err("startsAt")}
          </div>
          <div>
            <Label htmlFor="d-ends" className="mb-1.5">
              Fermeture (facultatif)
            </Label>
            <Input id="d-ends" name="endsAt" type="datetime-local" defaultValue={values.endsAt} />
            {err("endsAt")}
          </div>
          <div>
            <Label htmlFor="d-tone" className="mb-1.5">
              Couleur
            </Label>
            <select
              id="d-tone"
              name="tone"
              defaultValue={values.tone}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {DROP_TONES.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={values.featured}
              className="size-4 accent-[var(--ink)]"
            />
            Mettre en avant sur l&apos;accueil
          </label>
          <Button type="submit" className="col-span-2" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteDropButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Supprimer ce drop ? Ses pièces restent dans la boutique.")) return;
        startTransition(async () => {
          const result = await deleteDrop(id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
          router.refresh();
        });
      }}
    >
      Supprimer
    </Button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { reviewSellRequest } from "./actions";

export function ReviewForm({
  id,
  status,
  offer,
  notes,
}: {
  id: string;
  status: string;
  offer: string;
  notes: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="grid gap-3 sm:grid-cols-[10rem_8rem_1fr_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await reviewSellRequest({
            id,
            status: form.get("status"),
            offer: form.get("offer"),
            adminNotes: form.get("adminNotes"),
          });
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
          router.refresh();
        });
      }}
    >
      <div>
        <Label htmlFor={`status-${id}`} className="mb-1.5">
          Statut
        </Label>
        <select
          id={`status-${id}`}
          name="status"
          defaultValue={status}
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="SUBMITTED">Reçue</option>
          <option value="REVIEWING">En cours</option>
          <option value="ACCEPTED">Accepter avec une offre</option>
          <option value="DECLINED">Refuser</option>
        </select>
      </div>
      <div>
        <Label htmlFor={`offer-${id}`} className="mb-1.5">
          Offre (DT)
        </Label>
        <Input id={`offer-${id}`} name="offer" inputMode="decimal" defaultValue={offer} />
      </div>
      <div>
        <Label htmlFor={`notes-${id}`} className="mb-1.5">
          Note
        </Label>
        <Input
          id={`notes-${id}`}
          name="adminNotes"
          defaultValue={notes}
          placeholder="Appelé·e le…, rendez-vous pour récupérer…"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

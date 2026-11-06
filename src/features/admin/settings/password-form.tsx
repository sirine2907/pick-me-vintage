"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { changePassword } from "./actions";

const fields = [
  { name: "current", label: "Mot de passe actuel", autoComplete: "current-password" },
  { name: "next", label: "Nouveau mot de passe", autoComplete: "new-password" },
  { name: "confirm", label: "Confirmer le nouveau mot de passe", autoComplete: "new-password" },
] as const;

export function PasswordForm() {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    (_prev, formData) =>
      changePassword({
        current: formData.get("current"),
        next: formData.get("next"),
        confirm: formData.get("confirm"),
      }),
    null,
  );

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message);
      form.current?.reset();
    }
  }, [state]);

  return (
    <form ref={form} action={action} className="max-w-md space-y-4">
      {fields.map((field) => {
        const error = state && !state.ok ? state.fieldErrors?.[field.name]?.[0] : undefined;
        return (
          <div key={field.name}>
            <Label htmlFor={`pw-${field.name}`} className="mb-1.5">
              {field.label}
            </Label>
            <Input
              id={`pw-${field.name}`}
              name={field.name}
              type="password"
              autoComplete={field.autoComplete}
              required
              aria-invalid={error ? true : undefined}
            />
            {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
          </div>
        );
      })}
      {state && !state.ok && !state.fieldErrors && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </Button>
    </form>
  );
}

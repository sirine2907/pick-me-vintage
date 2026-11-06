"use client";

import { LogInIcon } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { signInWithPassword } from "./actions";

export function PasswordSignInForm() {
  // Form actions reset the inputs afterwards; keep the email so a wrong
  // password only means typing the password again.
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    (_prev, formData) =>
      signInWithPassword({ email: formData.get("email"), password: formData.get("password") }),
    null,
  );

  return (
    <form action={action} className="space-y-4">
      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="admin-email">Email</Label>
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-12 rounded-full bg-background px-5"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="admin-password">Mot de passe</Label>
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-12 rounded-full bg-background px-5"
        />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        <LogInIcon data-icon="inline-start" />
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}

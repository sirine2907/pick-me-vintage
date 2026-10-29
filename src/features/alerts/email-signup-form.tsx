"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BellIcon, CheckIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

const schema = z.object({ email: z.email("Please enter a valid email address.") });

/**
 * A one-field email form shared by "notify me about similar items" and
 * "remind me about this drop". The server action does the real validation.
 */
export function EmailSignupForm({
  action,
  defaultEmail = "",
  buttonLabel,
  inputLabel,
  className,
}: {
  action: (email: string) => Promise<ActionResult>;
  defaultEmail?: string;
  buttonLabel: string;
  inputLabel: string;
  className?: string;
}) {
  const id = useId();
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: defaultEmail } });

  if (done) {
    return (
      <p role="status" className={cn("flex items-center gap-2 text-sm", className)}>
        <CheckIcon className="size-4 shrink-0 text-success" aria-hidden="true" /> {done}
      </p>
    );
  }

  return (
    <form
      noValidate
      className={className}
      onSubmit={handleSubmit(({ email }) =>
        startTransition(async () => {
          const result = await action(email);
          if (result.ok) setDone(result.message ?? "Done.");
          else setError("email", { message: result.fieldErrors?.email?.[0] ?? result.error });
        }),
      )}
    >
      <label htmlFor={id} className="sr-only">
        {inputLabel}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="h-11 rounded-full bg-background px-4"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? `${id}-error` : undefined}
          {...register("email")}
        />
        <Button type="submit" disabled={pending} className="shrink-0">
          <BellIcon data-icon="inline-start" />
          {buttonLabel}
        </Button>
      </div>
      {errors.email && (
        <p id={`${id}-error`} className="mt-2 text-sm text-destructive">
          {errors.email.message}
        </p>
      )}
    </form>
  );
}

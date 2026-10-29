"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon, CheckIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { subscribeToNewsletter } from "./actions";

const schema = z.object({ email: z.email("Please enter a valid email address.") });

export function NewsletterForm({
  source,
  className,
  inverted = false,
}: {
  source: "footer" | "home" | "drops";
  className?: string;
  /** For use on the dark ink panel. */
  inverted?: boolean;
}) {
  const id = useId();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await subscribeToNewsletter({ ...values, source });
      if (result.ok) setMessage(result.message ?? "Subscribed.");
      else setError("email", { message: result.fieldErrors?.email?.[0] ?? result.error });
    }),
  );

  if (message) {
    return (
      <p role="status" className={cn("flex items-center gap-2 text-sm", className)}>
        <CheckIcon
          className={cn("size-4", inverted ? "text-sage" : "text-success")}
          aria-hidden="true"
        />
        {message}
      </p>
    );
  }

  const errorId = `${id}-error`;
  return (
    <form onSubmit={onSubmit} noValidate className={className}>
      <label htmlFor={`${id}-email`} className="sr-only">
        Email address
      </label>
      <div className="flex gap-2">
        <Input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="h-11 rounded-full bg-background px-4"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? errorId : undefined}
          {...register("email")}
        />
        <Button
          type="submit"
          disabled={pending}
          aria-label="Subscribe"
          size="icon"
          variant={inverted ? "brand" : "default"}
        >
          <ArrowRightIcon className="size-5" />
        </Button>
      </div>
      {errors.email && (
        <p
          id={errorId}
          className={cn("mt-2 text-sm", inverted ? "text-cream" : "text-destructive")}
        >
          {errors.email.message}
        </p>
      )}
    </form>
  );
}

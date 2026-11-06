"use client";

import { RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { BrandMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function ErrorContent({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center"
      role="alert"
    >
      <BrandMark className="size-14 text-terracotta-deep" />
      <h1 className="mt-8 text-4xl sm:text-5xl">Un fil qui dépasse</h1>
      <p className="mt-4 text-muted-foreground">
        Un souci de notre côté. Votre panier ne bouge pas et vos pièces réservées restent à vous
        pour l&apos;instant. Réessayez.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted-foreground">Référence : {error.digest}</p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" /> Réessayer
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  );
}

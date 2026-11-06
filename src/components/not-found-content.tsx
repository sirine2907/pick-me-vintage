import Link from "next/link";
import { BrandMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <BrandMark className="size-14 text-terracotta-deep motion-safe:animate-[spin_20s_linear_infinite]" />
      <p className="eyebrow mt-8">Erreur 404</p>
      <h1 className="mt-3 text-5xl">Celle-ci a trouvé preneur</h1>
      <p className="mt-4 text-muted-foreground">
        …ou elle n&apos;a jamais existé. Cette page n&apos;est pas sur le portant. Chaque pièce est
        unique, alors les liens vers des pièces vendues finissent par disparaître.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/shop">Voir ce qui est dispo</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  );
}

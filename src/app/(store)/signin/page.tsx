import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { googleEnabled } from "@/auth";
import { getCurrentUser, safeCallbackUrl } from "@/features/auth/session";
import { SignInForm } from "@/features/auth/sign-in-form";
import { emailEnabled } from "@/lib/email/enabled";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à Pick Me Vintage avec un lien envoyé par email.",
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  Verification: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau ci-dessous.",
  OAuthAccountNotLinked:
    "Cet email est déjà lié à un autre mode de connexion. Utilisez plutôt le lien par email.",
  AccessDenied: "Connexion annulée.",
};

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <div className="mx-auto grid max-w-md px-4 pt-16 sm:px-6">
      <BrandMark className="size-10 text-terracotta-deep" />
      <h1 className="mt-6 text-4xl">Bon retour !</h1>
      <p className="mt-2 text-muted-foreground">
        Pas de mot de passe : on vous envoie un lien par email qui vous connecte directement.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
          <SignInContent searchParams={props.searchParams} />
        </Suspense>
      </div>
      <Link href="/signin/admin" className="link-hand mt-10 text-sm text-muted-foreground">
        Espace boutique
      </Link>
    </div>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/signin">, "searchParams">) {
  // Without email there is no way to receive a link, so only the admin login exists.
  if (!emailEnabled()) notFound();
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);
  const error =
    typeof params.error === "string"
      ? (ERRORS[params.error] ?? "La connexion n'a pas marché. Merci de réessayer.")
      : undefined;
  return (
    <SignInForm callbackUrl={callbackUrl} googleEnabled={googleEnabled} initialError={error} />
  );
}

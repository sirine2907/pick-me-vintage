import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, isAdmin } from "@/features/auth/session";
import { PasswordSignInForm } from "@/features/auth/password-sign-in-form";

export const metadata: Metadata = {
  title: "Espace boutique",
  robots: { index: false, follow: false },
};

export default function AdminSignInPage() {
  return (
    <div className="mx-auto grid max-w-md px-4 pt-16 sm:px-6">
      <BrandMark className="size-10 text-terracotta-deep" />
      <h1 className="mt-6 text-4xl">Espace boutique</h1>
      <p className="mt-2 text-muted-foreground">
        Connexion réservée à l&apos;équipe Pick Me Vintage.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-56 rounded-2xl" />}>
          <AlreadySignedIn />
        </Suspense>
      </div>
    </div>
  );
}

async function AlreadySignedIn() {
  const user = await getCurrentUser();
  if (user && (await isAdmin(user))) redirect("/admin");
  return <PasswordSignInForm />;
}

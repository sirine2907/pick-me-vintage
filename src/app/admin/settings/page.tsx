import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { PasswordForm } from "@/features/admin/settings/password-form";
import { signOutAction } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Mot de passe" };

export default function AdminSettingsPage() {
  return (
    <>
      <AdminPageHeader
        title="Mot de passe"
        description="Changez le mot de passe de votre espace boutique."
        actions={
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Se déconnecter
            </Button>
          </form>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 max-w-md rounded-2xl" />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const admin = await requireAdmin();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Connecté·e avec {admin.email}</p>
      <PasswordForm />
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { AddAddressDialog, AddressActions } from "@/features/account/address-form";
import { formatPhone } from "@/features/account/schemas";
import { requireUser } from "@/features/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Adresses" };

export default function AddressesPage() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Mes adresses</h1>
          <p className="mt-2 text-muted-foreground">
            Votre adresse par défaut est remplie automatiquement à la commande.
          </p>
        </div>
        <AddAddressDialog />
      </div>
      <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
        <AddressList />
      </Suspense>
    </>
  );
}

async function AddressList() {
  const user = await requireUser("/account/addresses");
  const addresses = await db.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  if (addresses.length === 0) {
    return (
      <EmptyState title="Aucune adresse pour l'instant">
        Ajoutez-en une maintenant, ou on vous la demandera à la commande.
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {addresses.map((a) => (
        <li key={a.id} className="flex flex-col rounded-2xl bg-card p-5 ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium">{a.name}</p>
            {a.isDefault && (
              <span className="rounded-full bg-sage/40 px-2.5 py-0.5 text-xs">Par défaut</span>
            )}
          </div>
          <address className="mt-2 flex-1 text-sm text-muted-foreground not-italic">
            {a.line1}
            {a.line2 && <>, {a.line2}</>}
            <br />
            {a.postalCode} {a.city}, {a.governorate}
            <br />
            {formatPhone(a.phone)}
          </address>
          <div className="mt-4">
            <AddressActions id={a.id} isDefault={a.isDefault} />
          </div>
        </li>
      ))}
    </ul>
  );
}

import { MessageCircleIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TrackOrderForm } from "@/features/checkout/components/track-order-form";
import { LAST_ORDER_COOKIE } from "@/features/checkout/last-order";
import { whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Suivre ma commande",
  description: "Retrouvez où en est votre commande avec son numéro et votre téléphone.",
};

export default function TrackPage() {
  const whatsapp = whatsappUrl("Bonjour, j'ai une question sur ma commande");
  return (
    <div className="mx-auto max-w-3xl px-4 pt-14 sm:px-6">
      <p className="eyebrow">Suivi</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Où en est ma commande ?</h1>
      <p className="mt-3 text-muted-foreground">
        Entrez le numéro reçu après votre commande (PMV-…) et le téléphone que vous avez donné.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
          <TrackWithLastOrder />
        </Suspense>
      </div>
      {whatsapp && (
        <a
          href={whatsapp}
          rel="noopener"
          className="link-hand mt-10 inline-flex items-center gap-2 text-sm"
        >
          <MessageCircleIcon className="size-4" aria-hidden="true" />
          Une question ? Écrivez-nous sur WhatsApp
        </a>
      )}
    </div>
  );
}

async function TrackWithLastOrder() {
  const lastOrder = (await cookies()).get(LAST_ORDER_COOKIE)?.value;
  return <TrackOrderForm defaultNumber={lastOrder} />;
}

import { CameraIcon, HandCoinsIcon, PackageOpenIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/session";
import { SellForm } from "@/features/sell/sell-form";

export const metadata: Metadata = {
  title: "Vendre chez nous",
  description:
    "Vous avez des pièces vintage qui méritent une deuxième vie ? Envoyez-nous des photos, on vous fait une offre sous 3 jours.",
  alternates: { canonical: "/sell" },
};

const steps = [
  {
    icon: CameraIcon,
    title: "Prenez quelques photos",
    body: "Devant, dos, l'étiquette et les défauts. La lumière du jour, c'est parfait.",
  },
  {
    icon: HandCoinsIcon,
    title: "Recevez une offre",
    body: "On vous rappelle sous 3 jours avec un prix.",
  },
  {
    icon: PackageOpenIcon,
    title: "On récupère la pièce",
    body: "Si l'offre vous plaît, on s'organise ensemble pour la récupérer et vous payer.",
  },
];

export default function SellPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow">Vendre chez nous</p>
          <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
            Offrez une <em className="text-terracotta-deep">deuxième vie</em> à vos pièces.
          </h1>
          <p className="mt-4 text-muted-foreground">
            On achète du vintage et de la belle seconde main des années 60 au début des années 2000
            : mailles, jeans, vestes, robes, sacs en cuir et bottes.
          </p>
          <ol className="mt-10 space-y-6">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sand">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-lg">
                    {i + 1}. {step.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <section
          aria-label="Proposer une pièce"
          className="rounded-3xl bg-card p-6 ring-1 ring-border sm:p-8"
        >
          <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
            <SellGate />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function SellGate() {
  const user = await getCurrentUser();
  return <SellForm defaultName={user?.name ?? ""} signedIn={Boolean(user)} />;
}

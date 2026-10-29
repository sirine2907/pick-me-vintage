import { CameraIcon, HandCoinsIcon, PackageOpenIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/session";
import { SellForm } from "@/features/sell/sell-form";

export const metadata: Metadata = {
  title: "Sell to us",
  description:
    "Have vintage pieces that deserve a second bloom? Send us photos and details, and we'll make you an offer within 3 working days.",
  alternates: { canonical: "/sell" },
};

const steps = [
  {
    icon: CameraIcon,
    title: "Snap a few photos",
    body: "Front, back, the label and any flaws. Natural light is perfect.",
  },
  {
    icon: HandCoinsIcon,
    title: "Get an offer",
    body: "We reply within 3 working days with a cash offer or store credit (+20%).",
  },
  {
    icon: PackageOpenIcon,
    title: "Post it, free",
    body: "Accept and we'll email a prepaid label. Paid the day it arrives.",
  },
];

export default function SellPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow">Sell to us</p>
          <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
            Give your old favourites a <em className="text-terracotta-deep">second bloom.</em>
          </h1>
          <p className="mt-4 text-muted-foreground">
            We buy vintage and quality pre-loved pieces from the 60s to the early 2000s: knitwear,
            denim, outerwear, dresses, leather bags and boots.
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
          aria-label="Submit a piece"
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
  if (!user) {
    return (
      <div className="py-10 text-center">
        <h2 className="text-3xl">Sign in to send us your pieces</h2>
        <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
          We&apos;ll keep your submissions and our offers together in your account.
        </p>
        <Button asChild className="mt-6">
          <Link href="/signin?callbackUrl=%2Fsell">Sign in with email</Link>
        </Button>
      </div>
    );
  }
  return <SellForm />;
}

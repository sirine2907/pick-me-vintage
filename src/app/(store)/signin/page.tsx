import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BloomMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { googleEnabled } from "@/auth";
import { getCurrentUser, safeCallbackUrl } from "@/features/auth/session";
import { SignInForm } from "@/features/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Second Bloom with a magic link: no password to remember.",
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  Verification: "That sign-in link has expired or was already used. Request a fresh one below.",
  OAuthAccountNotLinked:
    "That email is already linked to another sign-in method. Use your email link instead.",
  AccessDenied: "Sign-in was cancelled.",
};

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <div className="mx-auto grid max-w-md px-4 pt-16 sm:px-6">
      <BloomMark className="size-10 text-terracotta-deep" />
      <h1 className="mt-6 text-4xl">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">
        No passwords here. We&apos;ll email you a link that signs you straight in.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
          <SignInContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/signin">, "searchParams">) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);
  const error =
    typeof params.error === "string"
      ? (ERRORS[params.error] ?? "Something went wrong signing you in. Please try again.")
      : undefined;
  return (
    <SignInForm callbackUrl={callbackUrl} googleEnabled={googleEnabled} initialError={error} />
  );
}

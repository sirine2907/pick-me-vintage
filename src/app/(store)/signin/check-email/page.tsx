import { MailOpenIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-16 text-center sm:px-6">
      <MailOpenIcon className="mx-auto size-12 text-terracotta-deep" aria-hidden="true" />
      <h1 className="mt-6 text-4xl">Check your inbox</h1>
      <p className="mt-3 text-muted-foreground">
        We&apos;ve sent you a sign-in link. It works once and expires in 24 hours. Can&apos;t find
        it? Peek in your promotions or spam folder.
      </p>
      <Link href="/signin" className="link-hand mt-8 inline-block text-sm">
        Use a different email
      </Link>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav, AccountNavFallback } from "@/features/account/account-nav";

export const metadata: Metadata = {
  title: { default: "Your account", template: "%s · Your account · Second Bloom" },
  robots: { index: false },
};

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
      <p className="eyebrow">Your account</p>
      <nav aria-label="Account" className="mt-4 mb-10">
        <Suspense fallback={<AccountNavFallback />}>
          <AccountNav />
        </Suspense>
      </nav>
      {children}
    </div>
  );
}

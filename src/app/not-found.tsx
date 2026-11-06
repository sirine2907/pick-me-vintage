import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

/** Unmatched URLs render outside the (store) layout, so add the chrome here. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}

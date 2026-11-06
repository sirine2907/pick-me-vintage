import { HeartIcon, PackageSearchIcon, SearchIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { BagButton, BagButtonFallback } from "@/features/cart/components/bag-button";
import { FREE_SHIPPING_THRESHOLD_MILLIMES } from "@/features/cart/totals";
import { emailEnabled } from "@/lib/email/enabled";
import { formatPrice } from "@/lib/money";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavLinksStatic } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const accounts = emailEnabled();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Aller au contenu
      </a>
      <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-cream">
        Paiement à la livraison · Livraison offerte dès{" "}
        {formatPrice(FREE_SHIPPING_THRESHOLD_MILLIMES)}
      </div>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
          <MobileMenu accounts={accounts} />
          <Logo className="mr-auto md:mr-0" />
          <nav aria-label="Principal" className="mx-auto hidden md:block">
            <Suspense fallback={<NavLinksStatic className="flex items-center gap-8 text-sm" />}>
              <NavLinks className="flex items-center gap-8 text-sm" />
            </Suspense>
          </nav>
          <div className="flex items-center">
            <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
              <Link href="/shop#search" aria-label="Rechercher">
                <SearchIcon className="size-5" />
              </Link>
            </Button>
            <ThemeToggle />
            {accounts ? (
              <>
                <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
                  <Link href="/account/wishlist" aria-label="Favoris">
                    <HeartIcon className="size-5" />
                  </Link>
                </Button>
                <Button variant="ghost" size="icon" asChild>
                  <Link href="/account" aria-label="Mon compte">
                    <UserRoundIcon className="size-5" />
                  </Link>
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="icon" asChild>
                <Link href="/track" aria-label="Suivre ma commande">
                  <PackageSearchIcon className="size-5" />
                </Link>
              </Button>
            )}
            <Suspense fallback={<BagButtonFallback />}>
              <BagButton />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}

import { HeartIcon, SearchIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { BagButton, BagButtonFallback } from "@/features/cart/components/bag-button";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavLinksStatic } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-cream">
        Every piece is one of a kind · Free shipping over $150
      </div>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
          <MobileMenu />
          <Logo className="mr-auto md:mr-0" />
          <nav aria-label="Main" className="mx-auto hidden md:block">
            <Suspense fallback={<NavLinksStatic className="flex items-center gap-8 text-sm" />}>
              <NavLinks className="flex items-center gap-8 text-sm" />
            </Suspense>
          </nav>
          <div className="flex items-center">
            <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
              <Link href="/shop#search" aria-label="Search the shop">
                <SearchIcon className="size-5" />
              </Link>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
              <Link href="/account/wishlist" aria-label="Wishlist">
                <HeartIcon className="size-5" />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" asChild>
              <Link href="/account" aria-label="Your account">
                <UserRoundIcon className="size-5" />
              </Link>
            </Button>
            <Suspense fallback={<BagButtonFallback />}>
              <BagButton />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}

"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { site } from "@/lib/site";
import { NavLinks } from "./nav-links";

export function MobileMenu({ accounts }: { accounts: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Ouvrir le menu">
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85vw] max-w-sm bg-background px-6">
        <SheetHeader className="px-0">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription>{site.tagline}</SheetDescription>
        </SheetHeader>
        <nav aria-label="Menu mobile">
          <NavLinks onNavigate={close} className="flex flex-col gap-5 font-heading text-3xl" />
        </nav>
        <div className="mt-auto flex flex-col gap-3 pb-8 text-sm text-muted-foreground">
          {accounts && (
            <>
              <Link href="/account" onClick={close} className="link-hand w-fit">
                Mon compte
              </Link>
              <Link href="/account/wishlist" onClick={close} className="link-hand w-fit">
                Favoris
              </Link>
            </>
          )}
          <Link href="/track" onClick={close} className="link-hand w-fit">
            Suivre ma commande
          </Link>
          <Link href="/drops" onClick={close} className="link-hand w-fit">
            Calendrier des drops
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

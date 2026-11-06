import { ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { readCartId } from "../cart-cookie";

function BagLink({ count }: { count: number }) {
  return (
    <Button variant="ghost" size="icon" asChild className="relative">
      <Link
        href="/cart"
        aria-label={
          count > 0 ? `Mon panier, ${count} ${count === 1 ? "pièce" : "pièces"}` : "Mon panier"
        }
      >
        <ShoppingBagIcon className="size-5" />
        {count > 0 && (
          <span
            aria-hidden="true"
            data-testid="bag-count"
            className="absolute top-1.5 right-1 grid size-[1.15rem] place-items-center rounded-full bg-terracotta-deep text-[0.65rem] font-semibold text-primary-foreground"
          >
            {count}
          </span>
        )}
      </Link>
    </Button>
  );
}

export function BagButtonFallback() {
  return <BagLink count={0} />;
}

export async function BagButton() {
  await connection();
  const cartId = await readCartId();
  const count = cartId
    ? await db.reservation.count({ where: { cartId, expiresAt: { gt: new Date() } } })
    : 0;
  return <BagLink count={count} />;
}

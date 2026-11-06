"use client";

import { CheckIcon, ShoppingBagIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToCart } from "../actions";

export function AddToBagButton({ productId, inBag }: { productId: string; inBag: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (inBag) {
    return (
      <Button asChild size="lg" variant="outline" className="w-full">
        <Link href="/cart">
          <CheckIcon data-icon="inline-start" />
          Dans votre panier · voir
        </Link>
      </Button>
    );
  }

  return (
    <Button
      size="lg"
      variant="brand"
      className="w-full"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await addToCart(productId);
          if (result.ok) {
            toast.success(result.message, {
              action: { label: "Voir le panier", onClick: () => router.push("/cart") },
            });
          } else {
            toast.error(result.error);
          }
          router.refresh();
        })
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={pending ? "pending" : "idle"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.15 }}
          className="inline-flex items-center gap-2"
        >
          <ShoppingBagIcon className="size-4" aria-hidden="true" />
          {pending ? "On vous la réserve…" : "Ajouter au panier"}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

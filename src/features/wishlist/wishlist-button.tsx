"use client";

import { HeartIcon } from "lucide-react";
import { motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleWishlist } from "./actions";

export function WishlistButton({
  productId,
  productTitle,
  initialWishlisted,
  className,
  size = "sm",
}: {
  productId: string;
  productTitle: string;
  initialWishlisted: boolean;
  className?: string;
  size?: "sm" | "lg";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [wishlisted, setOptimistic] = useOptimistic(initialWishlisted);

  const onClick = () =>
    startTransition(async () => {
      setOptimistic(!wishlisted);
      const result = await toggleWishlist(productId);
      if (!result.ok) {
        if (result.error === "unauthenticated") {
          toast("Sign in to save pieces to your wishlist.");
          router.push(`/signin?callbackUrl=${encodeURIComponent(pathname)}`);
        } else {
          toast.error(result.error);
        }
        return;
      }
      toast(result.data?.wishlisted ? "Saved to your wishlist" : "Removed from your wishlist");
      router.refresh();
    });

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={pending}
      whileTap={{ scale: 0.85 }}
      aria-pressed={wishlisted}
      aria-label={
        wishlisted ? `Remove ${productTitle} from wishlist` : `Save ${productTitle} to wishlist`
      }
      className={cn(
        "grid place-items-center rounded-full bg-paper/85 text-ink shadow-sm backdrop-blur transition-colors hover:bg-paper",
        size === "sm" ? "size-10" : "size-12 border border-border",
        className,
      )}
    >
      <HeartIcon
        className={cn(
          size === "sm" ? "size-[1.15rem]" : "size-5",
          "transition-colors",
          wishlisted && "fill-terracotta-deep text-terracotta-deep",
        )}
        aria-hidden="true"
      />
    </motion.button>
  );
}

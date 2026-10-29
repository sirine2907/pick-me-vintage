"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { removeFromCart } from "../actions";

export function RemoveFromBagButton({ productId, title }: { productId: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="link-hand text-sm text-muted-foreground disabled:opacity-50"
      aria-label={`Remove ${title} from your bag`}
      onClick={() =>
        startTransition(async () => {
          const result = await removeFromCart(productId);
          if (result.ok) toast(result.message);
          else toast.error(result.error);
          router.refresh();
        })
      }
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

import Image from "next/image";
import Link from "next/link";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { emailEnabled } from "@/lib/email/enabled";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ERA_LABELS, sizeLabel } from "../constants";
import type { ProductCardData } from "../queries";

export function ProductCard({
  product,
  wishlisted = false,
  priority = false,
}: {
  product: ProductCardData;
  wishlisted?: boolean;
  priority?: boolean;
}) {
  const [front, back] = product.images;
  const sold = product.status === "SOLD";

  return (
    <article className="group relative" data-testid="product-card">
      <div className="photo-frame relative aspect-[4/5]">
        {front && (
          <Image
            src={front.url}
            alt={front.alt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
            placeholder={front.blurDataUrl ? "blur" : "empty"}
            blurDataURL={front.blurDataUrl ?? undefined}
            className={cn(
              "object-cover transition duration-700 ease-out group-hover:scale-[1.03]",
              sold && "opacity-70 saturate-50",
            )}
          />
        )}
        {back && !sold && (
          <Image
            src={back.url}
            alt=""
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
            className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block"
          />
        )}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {sold ? (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[0.7rem] font-medium text-cream">
              Déjà partie
            </span>
          ) : product.reserved ? (
            <span className="rounded-full bg-paper/90 px-2.5 py-1 text-[0.7rem] font-medium text-ink backdrop-blur">
              Dans un panier
            </span>
          ) : null}
        </div>
        {emailEnabled() && (
          <WishlistButton
            productId={product.id}
            productTitle={product.title}
            initialWishlisted={wishlisted}
            className="absolute top-2 right-2 z-10"
          />
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">
            {product.brand} · {ERA_LABELS[product.era]} · {sizeLabel(product.size)}
          </p>
          <h3 className="mt-1 font-heading text-base leading-snug">
            <Link
              href={`/products/${product.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring focus-visible:after:outline-solid"
            >
              {product.title}
            </Link>
          </h3>
        </div>
        <p
          className={cn(
            "shrink-0 text-sm font-medium",
            sold && "text-muted-foreground line-through",
          )}
        >
          {formatPrice(product.priceMillimes)}
        </p>
      </div>
    </article>
  );
}

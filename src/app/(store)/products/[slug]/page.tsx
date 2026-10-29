import { PackageIcon, RulerIcon, SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { StockAlertForm } from "@/features/alerts/forms";
import { getCurrentUser } from "@/features/auth/session";
import { readCartId } from "@/features/cart/cart-cookie";
import { AddToBagButton } from "@/features/cart/components/add-to-bag-button";
import { ReservationTimer } from "@/features/cart/components/reservation-timer";
import { ConditionRating } from "@/features/catalog/components/condition-rating";
import { MeasurementsTable } from "@/features/catalog/components/measurements-table";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { CONDITION_DESCRIPTIONS, ERA_LABELS } from "@/features/catalog/constants";
import {
  type ProductDetail,
  getProductBySlug,
  getSimilarProducts,
  getWishlistIds,
} from "@/features/catalog/queries";
import { BreadcrumbJsonLd, ProductJsonLd } from "@/features/seo/json-ld";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { formatPrice } from "@/lib/money";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Piece not found" };
  const image = product.images[0];
  const description =
    `${product.brand} · ${ERA_LABELS[product.era]} · size ${product.size}. ${product.description}`.slice(
      0,
      160,
    );
  return {
    title: `${product.title} (${ERA_LABELS[product.era]})`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.title,
      description,
      images: image
        ? [{ url: image.url, width: image.width, height: image.height, alt: image.alt }]
        : [],
    },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <Suspense fallback={<ProductSkeleton />}>
        {params.then(({ slug }) => (
          <ProductContent slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function ProductContent({ slug }: { slug: string }) {
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [user, cartId] = await Promise.all([getCurrentUser(), readCartId()]);
  const wishlist = await getWishlistIds(user?.id);
  const now = new Date();
  const hold =
    product.reservation && product.reservation.expiresAt > now ? product.reservation : null;
  const heldByMe = Boolean(hold && cartId && hold.cartId === cartId);
  const sold = product.status === "SOLD";

  return (
    <>
      <ProductJsonLd product={product} />
      <BreadcrumbJsonLd
        items={[
          { name: "Shop", path: "/shop" },
          { name: product.category.name, path: `/shop?category=${product.category.slug}` },
          { name: product.title, path: `/products/${product.slug}` },
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/shop" className="link-hand">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/shop?category=${product.category.slug}`} className="link-hand">
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="truncate text-foreground">
            {product.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <ProductGallery images={product.images} sold={sold} />

        <div className="lg:pt-2">
          <p className="eyebrow">
            {product.brand} · {ERA_LABELS[product.era]}
          </p>
          <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{product.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-2xl font-medium">{formatPrice(product.priceCents)}</p>
            {!sold && (
              <span className="rounded-full border border-terracotta-deep px-3 py-1 text-xs font-medium text-terracotta-deep">
                Only 1 available
              </span>
            )}
            {heldByMe && hold && <ReservationTimer expiresAt={hold.expiresAt.toISOString()} />}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 text-sm">
            <div>
              <dt className="text-muted-foreground">Size</dt>
              <dd className="mt-0.5 font-medium">
                {/^\d+$/.test(product.size) ? `EU ${product.size}` : product.size}
                {product.sizeNote && (
                  <span className="block font-normal text-muted-foreground">
                    {product.sizeNote}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Condition</dt>
              <dd className="mt-1 font-medium">
                <ConditionRating condition={product.condition} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fabric</dt>
              <dd className="mt-0.5">{product.fabric}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Colour</dt>
              <dd className="mt-0.5 capitalize">{product.color}</dd>
            </div>
          </dl>

          <div className="mt-6 flex items-start gap-3">
            <div className="flex-1">
              <Availability
                product={product}
                sold={sold}
                heldByMe={heldByMe}
                heldByOther={Boolean(hold) && !heldByMe}
                userEmail={user?.email ?? undefined}
              />
            </div>
            <WishlistButton
              productId={product.id}
              productTitle={product.title}
              initialWishlisted={wishlist.has(product.id)}
              size="lg"
            />
          </div>

          <p className="mt-8 leading-relaxed text-foreground/85">{product.description}</p>

          <section className="mt-8 rounded-2xl bg-sand/50 p-5" aria-labelledby="condition-heading">
            <h2
              id="condition-heading"
              className="flex items-center gap-2 font-sans text-sm font-semibold"
            >
              <SparklesIcon className="size-4" aria-hidden="true" /> Condition notes
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {CONDITION_DESCRIPTIONS[product.condition]}
            </p>
            <p className="mt-2 text-sm">
              {product.conditionNotes ??
                "No flaws to report. It's been gently cleaned and is ready to wear."}
            </p>
          </section>

          <section className="mt-8" aria-labelledby="measurements-heading">
            <h2
              id="measurements-heading"
              className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold"
            >
              <RulerIcon className="size-4" aria-hidden="true" /> Measurements
            </h2>
            <MeasurementsTable measurements={product.measurements} />
            <p className="mt-2 text-xs text-muted-foreground">
              Measured flat, seam to seam. Compare with a piece you already love.
            </p>
          </section>

          <p className="mt-8 flex items-start gap-2 text-sm text-muted-foreground">
            <PackageIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Ships in 2–3 days, wrapped in tissue. Free shipping on orders over $150.
          </p>
        </div>
      </div>

      <section className="mt-24" aria-labelledby="similar-heading">
        <h2 id="similar-heading" className="mb-8 text-3xl">
          You might also love
        </h2>
        <Suspense fallback={<ProductGridSkeleton count={4} className="lg:grid-cols-4" />}>
          <SimilarPieces product={product} wishlist={wishlist} />
        </Suspense>
      </section>
    </>
  );
}

function Availability({
  product,
  sold,
  heldByMe,
  heldByOther,
  userEmail,
}: {
  product: ProductDetail;
  sold: boolean;
  heldByMe: boolean;
  heldByOther: boolean;
  userEmail?: string;
}) {
  if (sold) {
    return (
      <div className="rounded-2xl border border-border p-4" data-testid="sold-panel">
        <p className="font-heading text-lg">This one found a home.</p>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">
          Want first dibs on something similar? We&apos;ll email you when a{" "}
          {product.category.name.toLowerCase()} piece in size {product.size} or from the{" "}
          {ERA_LABELS[product.era]} lands.
        </p>
        <StockAlertForm productId={product.id} defaultEmail={userEmail} />
      </div>
    );
  }
  if (heldByOther) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-4 text-sm" role="status">
        <p className="font-medium">Someone has this in their bag right now.</p>
        <p className="mt-1 text-muted-foreground">
          Holds last 15 minutes. If they don&apos;t check out, it&apos;ll be back on the rail.
        </p>
      </div>
    );
  }
  return <AddToBagButton productId={product.id} inBag={heldByMe} />;
}

async function SimilarPieces({
  product,
  wishlist,
}: {
  product: ProductDetail;
  wishlist: Set<string>;
}) {
  const similar = await getSimilarProducts(product);
  if (similar.length === 0) {
    return (
      <p className="text-muted-foreground">
        Nothing similar on the rail right now. Check back after the next drop.
      </p>
    );
  }
  return <ProductGrid products={similar} wishlist={wishlist} className="lg:grid-cols-4" />;
}

function ProductSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
      <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

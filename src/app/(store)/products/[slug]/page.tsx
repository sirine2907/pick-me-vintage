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
import { CONDITION_DESCRIPTIONS, ERA_LABELS, colorLabel } from "@/features/catalog/constants";
import { FREE_SHIPPING_THRESHOLD_MILLIMES, SHIPPING_FLAT_MILLIMES } from "@/features/cart/totals";
import {
  type ProductDetail,
  getProductBySlug,
  getSimilarProducts,
  getWishlistIds,
} from "@/features/catalog/queries";
import { BreadcrumbJsonLd, ProductJsonLd } from "@/features/seo/json-ld";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { emailEnabled } from "@/lib/email/enabled";
import { formatPrice } from "@/lib/money";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Pièce introuvable" };
  const description =
    `${product.brand} · ${ERA_LABELS[product.era]} · size ${product.size}. ${product.description}`.slice(
      0,
      160,
    );
  return {
    title: `${product.title} (${ERA_LABELS[product.era]})`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    // The social card comes from ./opengraph-image.tsx.
    openGraph: { type: "website", title: product.title, description },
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
          { name: "Boutique", path: "/shop" },
          { name: product.category.name, path: `/shop?category=${product.category.slug}` },
          { name: product.title, path: `/products/${product.slug}` },
        ]}
      />
      <nav aria-label="Fil d’Ariane" className="mb-6 text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/shop" className="link-hand">
              Boutique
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
            <p className="text-2xl font-medium">{formatPrice(product.priceMillimes)}</p>
            {!sold && (
              <span className="rounded-full border border-terracotta-deep px-3 py-1 text-xs font-medium text-terracotta-deep">
                Pièce unique
              </span>
            )}
            {heldByMe && hold && <ReservationTimer expiresAt={hold.expiresAt.toISOString()} />}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 text-sm">
            <div>
              <dt className="text-muted-foreground">Taille</dt>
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
              <dt className="text-muted-foreground">État</dt>
              <dd className="mt-1 font-medium">
                <ConditionRating condition={product.condition} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Matière</dt>
              <dd className="mt-0.5">{product.fabric}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Couleur</dt>
              <dd className="mt-0.5">{colorLabel(product.color)}</dd>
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
            {emailEnabled() && (
              <WishlistButton
                productId={product.id}
                productTitle={product.title}
                initialWishlisted={wishlist.has(product.id)}
                size="lg"
              />
            )}
          </div>

          <p className="mt-8 leading-relaxed text-foreground/85">{product.description}</p>

          <section className="mt-8 rounded-2xl bg-sand/50 p-5" aria-labelledby="condition-heading">
            <h2
              id="condition-heading"
              className="flex items-center gap-2 font-sans text-sm font-semibold"
            >
              <SparklesIcon className="size-4" aria-hidden="true" /> État en détail
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {CONDITION_DESCRIPTIONS[product.condition]}
            </p>
            <p className="mt-2 text-sm">
              {product.conditionNotes ??
                "Aucun défaut à signaler. Lavée en douceur, prête à porter."}
            </p>
          </section>

          <section className="mt-8" aria-labelledby="measurements-heading">
            <h2
              id="measurements-heading"
              className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold"
            >
              <RulerIcon className="size-4" aria-hidden="true" /> Mesures
            </h2>
            <MeasurementsTable measurements={product.measurements} />
            <p className="mt-2 text-xs text-muted-foreground">
              Mesurée à plat, d&apos;une couture à l&apos;autre. Comparez avec une pièce que vous
              aimez déjà.
            </p>
          </section>

          <p className="mt-8 flex items-start gap-2 text-sm text-muted-foreground">
            <PackageIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Livraison partout en Tunisie en 2 à 4 jours, {formatPrice(SHIPPING_FLAT_MILLIMES)}{" "}
            (offerte dès {formatPrice(FREE_SHIPPING_THRESHOLD_MILLIMES)}). Paiement en espèces à la
            livraison.
          </p>
        </div>
      </div>

      <section className="mt-24" aria-labelledby="similar-heading">
        <h2 id="similar-heading" className="mb-8 text-3xl">
          Vous aimerez aussi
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
        <p className="font-heading text-lg">Celle-ci a trouvé preneur.</p>
        {emailEnabled() ? (
          <>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">
              Envie d&apos;être prévenu·e en premier ? On vous écrit dès qu&apos;une pièce{" "}
              {product.category.name.toLowerCase()} en taille {product.size} ou des{" "}
              {ERA_LABELS[product.era].toLowerCase()} arrive.
            </p>
            <StockAlertForm productId={product.id} defaultEmail={userEmail} />
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Jetez un œil aux pièces similaires juste en dessous.
          </p>
        )}
      </div>
    );
  }
  if (heldByOther) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-4 text-sm" role="status">
        <p className="font-medium">Quelqu&apos;un l&apos;a dans son panier en ce moment.</p>
        <p className="mt-1 text-muted-foreground">
          La réservation dure 15 minutes. Si la commande n&apos;est pas passée, elle revient en
          vente.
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
        Rien de similaire pour l&apos;instant. Revenez après le prochain drop.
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

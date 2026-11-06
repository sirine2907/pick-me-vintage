import { CONDITION_LABELS, ERA_LABELS } from "@/features/catalog/constants";
import type { ProductDetail } from "@/features/catalog/queries";
import { absoluteUrl, site } from "@/lib/site";

/** Renders JSON-LD safely: `<` is escaped so content can never close the script tag. */
function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function OrganizationJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ClothingStore",
        name: site.name,
        description: site.description,
        url: site.url,
        logo: absoluteUrl("/icon.svg"),
        ...(site.contact.email ? { email: site.contact.email } : {}),
      }}
    />
  );
}

export function productJsonLd(product: ProductDetail) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.id,
    brand: { "@type": "Brand", name: product.brand },
    category: product.category.name,
    color: product.color,
    material: product.fabric,
    size: product.size,
    image: product.images.map((image) =>
      image.url.startsWith("http") ? image.url : absoluteUrl(image.url),
    ),
    // Every piece is pre-owned; the grade lives in the description.
    itemCondition: "https://schema.org/UsedCondition",
    additionalProperty: [
      { "@type": "PropertyValue", name: "Époque", value: ERA_LABELS[product.era] },
      { "@type": "PropertyValue", name: "État", value: CONDITION_LABELS[product.condition] },
    ],
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/products/${product.slug}`),
      priceCurrency: "TND",
      price: (product.priceMillimes / 1000).toFixed(3),
      availability:
        product.status === "SOLD" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
      seller: { "@type": "Organization", name: site.name },
    },
  };
}

export function ProductJsonLd({ product }: { product: ProductDetail }) {
  return <JsonLd data={productJsonLd(product)} />;
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.name,
          item: absoluteUrl(item.path),
        })),
      }}
    />
  );
}

import { ImageResponse } from "next/og";
import sharp from "sharp";
import { ERA_LABELS } from "@/features/catalog/constants";
import { getProductBySlug } from "@/features/catalog/queries";
import { formatPrice } from "@/lib/money";
import { storage } from "@/lib/storage";

export const alt = "Une pièce vintage unique chez Pick Me Vintage";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Per-product social card with the cover photo, title, era and price. */
export default async function ProductOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  let photo: string | null = null;
  const cover = product?.images[0];
  if (cover) {
    // Satori can't decode WebP, so convert the cover to a small PNG first.
    const file = await storage().get(cover.key);
    if (file) {
      const png = await sharp(file.body).resize(480, 600, { fit: "cover" }).png().toBuffer();
      photo = `data:image/png;base64,${png.toString("base64")}`;
    }
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f5efe6",
        color: "#2b2522",
        fontFamily: "serif",
        padding: 56,
        gap: 56,
      }}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
        <img
          src={photo}
          width={414}
          height={518}
          style={{ borderRadius: 28, objectFit: "cover" }}
          alt=""
        />
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28 }}>
          <div style={{ width: 18, height: 18, borderRadius: 999, background: "#c0683f" }} />
          Pick Me Vintage
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{ fontSize: 26, color: "#6b5f58", textTransform: "uppercase", letterSpacing: 4 }}
          >
            {product ? `${product.brand} · ${ERA_LABELS[product.era]}` : "Friperie vintage"}
          </div>
          <div style={{ fontSize: 64, lineHeight: 1.05 }}>{product?.title ?? "Pièce unique"}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 34 }}>
          {product && <span>{formatPrice(product.priceMillimes)}</span>}
          <span
            style={{
              fontSize: 22,
              border: "2px solid #9e4e2b",
              color: "#9e4e2b",
              borderRadius: 999,
              padding: "6px 18px",
            }}
          >
            {product?.status === "SOLD" ? "Déjà partie" : "Pièce unique"}
          </span>
        </div>
      </div>
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Site-wide social card: cream paper, ink type, a terracotta bloom. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "linear-gradient(135deg, #f5efe6 0%, #e8dccb 100%)",
        color: "#2b2522",
        fontFamily: "serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34 }}>
        <div style={{ width: 22, height: 22, borderRadius: 999, background: "#c0683f" }} />
        Second Bloom
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 92, lineHeight: 1.02, letterSpacing: -2 }}>Pre-loved,</div>
        <div
          style={{
            fontSize: 92,
            lineHeight: 1.02,
            letterSpacing: -2,
            color: "#9e4e2b",
            fontStyle: "italic",
          }}
        >
          re-loved.
        </div>
      </div>
      <div
        style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#6b5f58" }}
      >
        <span>Curated vintage, one of a kind.</span>
        <span>70s denim · office core · date night</span>
      </div>
    </div>,
    size,
  );
}

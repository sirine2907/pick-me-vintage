import sharp from "sharp";
import type { CategorySlug } from "./data";

/**
 * Generates soft, film-toned placeholder "photos" for seed products: a simple
 * garment silhouette on a warm gradient with grain and vignette. Everything is
 * drawn locally; no third-party imagery is used.
 */

const W = 960;
const H = 1200;

const SWATCH: Record<string, string> = {
  cream: "#e9dcc6",
  white: "#f4f0ea",
  black: "#3a3330",
  grey: "#8f8a86",
  brown: "#8a5a3b",
  camel: "#c39a6b",
  denim: "#6d86a6",
  blue: "#4f6f9a",
  green: "#6f7d4f",
  red: "#9e3b32",
  pink: "#dcaab0",
  purple: "#7c5a83",
  yellow: "#d8b45a",
  orange: "#c2703d",
  multi: "#b98b7d",
};

const BACKDROPS: [string, string][] = [
  ["#f3ebe0", "#dccdb7"], // cream → sand
  ["#f1e2de", "#d3aeaa"], // blush
  ["#e8ebdf", "#b9c3a3"], // sage
  ["#f2e3d6", "#d9a98c"], // apricot
  ["#ece6df", "#c7bbae"], // stone
];

const HANGER = `<g fill="none" stroke="#5a4c43" stroke-width="5" stroke-linecap="round" opacity=".75">
  <path d="M200 44c0-14 16-16 16-4 0 8-16 10-16 22"/><path d="M118 92 200 62l82 30"/></g>`;

const SHAPES: Record<CategorySlug, { hanger: boolean; body: string; details: string }> = {
  dresses: {
    hanger: true,
    body: "M166 92q34 18 68 0l12 92q4 20-8 30l64 238q-102 30-204 0l64-238q-12-10-8-30z",
    details: `<path d="M168 94 176 66M232 94l-8-28" stroke-width="5"/><path d="M150 214q50 16 100 0"/>`,
  },
  tops: {
    hanger: true,
    body: "M140 96q60 30 120 0l66 42-22 58-38-20 4 196q-70 16-140 0l4-196-38 20-22-58z",
    details: `<path d="M170 100q30 30 60 0"/><path d="M200 120v220" stroke-dasharray="2 18" stroke-width="7"/>`,
  },
  knitwear: {
    hanger: true,
    body: "M140 92q60 26 120 0l64 32 28 232-38 8-30-176 2 202q-86 14-172 0l2-202-30 176-38-8 28-232z",
    details: `<path d="M120 362q80 12 160 0M118 346q82 12 164 0M56 330l34-8M310 322l34 8"/><path d="M168 96q32 24 64 0"/>`,
  },
  outerwear: {
    hanger: true,
    body: "M150 84l50 46 50-46 70 32 26 260-36 6-18-188 6 278H102l6-278-18 188-36-6 26-260z",
    details: `<path d="M150 84l26 120 24-74 24 74 26-120"/><path d="M200 210v250"/><circle cx="184" cy="240" r="5"/><circle cx="184" cy="290" r="5"/><circle cx="184" cy="340" r="5"/>`,
  },
  denim: {
    hanger: false,
    body: "M128 70h144l18 390-70 6-20-286-20 286-70-6z",
    details: `<path d="M128 96h144M200 96v80M150 110q10 40 40 44M250 110q-10 40-40 44"/><path d="M140 430h62M218 430h62" stroke-dasharray="6 8"/>`,
  },
  skirts: {
    hanger: false,
    body: "M146 100h108l64 314q-118 26-236 0z",
    details: `<path d="M146 126h108"/><path d="M178 126 156 412M222 126l22 286M200 126v292" opacity=".5"/>`,
  },
  bags: {
    hanger: false,
    body: "M122 206q0-18 18-18h120q18 0 18 18l14 196q0 20-20 20H128q-20 0-20-20z",
    details: `<path d="M150 188q0-96 50-96t50 96" stroke-width="12" fill="none"/><path d="M118 250h164"/><rect x="186" y="238" width="28" height="24" rx="4"/>`,
  },
  shoes: {
    hanger: false,
    body: "M166 70h84l6 270q8 32 64 50 30 10 26 40H170l-6-26 10-64z",
    details: `<path d="M166 96h84M178 420v-30h52M214 120v200" opacity=".6"/>`,
  },
  accessories: {
    hanger: false,
    body: "M200 96l134 134-134 134L66 230z",
    details: `<path d="M200 128l102 102-102 102L98 230z"/><path d="M200 364q-10 50 18 86M200 364q14 46-8 90"/><circle cx="200" cy="230" r="22"/>`,
  },
};

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function svg({
  category,
  color,
  seed,
  view,
}: {
  category: CategorySlug;
  color: string;
  seed: number;
  view: 0 | 1 | 2;
}) {
  const shape = SHAPES[category];
  const fill = SWATCH[color] ?? SWATCH.camel;
  const light = ["cream", "white", "camel", "pink", "yellow"].includes(color);
  // Light garments get a deeper backdrop so they never vanish into it.
  const [bgA, bgB] =
    BACKDROPS[light ? [1, 2, 4][(seed + view) % 3] : (seed + view) % BACKDROPS.length];
  const tilt = view === 2 ? -7 : ((seed % 5) - 2) * 0.8;

  // View 0: full piece. View 1: close-up detail. View 2: tilted flat lay.
  const transform =
    view === 1
      ? "translate(-260 -200) scale(2.3)"
      : view === 2
        ? `translate(40 70) scale(.8) rotate(${tilt} 200 250)`
        : `translate(0 20) rotate(${tilt} 200 250)`;

  const pattern =
    seed % 3 === 0
      ? `<pattern id="p" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14 14 0" stroke="#000" stroke-opacity=".07" stroke-width="3"/></pattern>`
      : `<pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1.6" fill="#fff" fill-opacity=".16"/></pattern>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 400 500">
  <defs>
    <radialGradient id="bg" cx="38%" cy="28%" r="90%"><stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/></radialGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
    <radialGradient id="vig" cx="50%" cy="45%" r="75%"><stop offset=".6" stop-color="#2b2522" stop-opacity="0"/><stop offset="1" stop-color="#2b2522" stop-opacity=".28"/></radialGradient>
    ${pattern}
    <pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3h6M3 0v6" stroke="#2b2522" stroke-opacity=".12" stroke-width="1.2"/></pattern>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="${seed % 97}"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .16 0 0 0 0 .14 0 0 0 .5 0"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <rect width="400" height="500" fill="url(#bg)"/>
  <ellipse cx="${200 + (seed % 40) - 20}" cy="${90 + (seed % 30)}" rx="150" ry="70" fill="#fff" opacity=".25" filter="url(#soft)"/>
  <g transform="${transform}">
    <ellipse cx="206" cy="472" rx="130" ry="14" fill="#2b2522" opacity=".16" filter="url(#soft)"/>
    ${shape.hanger ? HANGER : ""}
    <path d="${shape.body}" fill="${fill}"/>
    <path d="${shape.body}" fill="url(#p)"/>
    ${view === 1 ? `<path d="${shape.body}" fill="url(#weave)"/>` : ""}
    <path d="${shape.body}" fill="url(#shade)"/>
    <g fill="none" stroke="#2b2522" stroke-opacity=".28" stroke-width="3" stroke-linecap="round">${shape.details}</g>
    <path d="${shape.body}" fill="none" stroke="#2b2522" stroke-opacity=".18" stroke-width="2"/>
  </g>
  <rect width="400" height="500" fill="url(#vig)"/>
  <rect width="400" height="500" filter="url(#grain)" opacity=".55"/>
</svg>`;
}

export type GeneratedImage = {
  buffer: Buffer;
  width: number;
  height: number;
  blurDataUrl: string;
};

export async function generateProductImages(
  key: string,
  category: CategorySlug,
  color: string,
): Promise<GeneratedImage[]> {
  const seed = hash(key);
  return Promise.all(
    ([0, 1, 2] as const).map(async (view) => {
      const png = sharp(Buffer.from(svg({ category, color, seed, view })));
      const buffer = await png.clone().webp({ quality: 80 }).toBuffer();
      const blur = await png.clone().resize(12, 15).webp({ quality: 40 }).toBuffer();
      return {
        buffer,
        width: W,
        height: H,
        blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
      };
    }),
  );
}

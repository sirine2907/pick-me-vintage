import type { Condition, Era } from "@/generated/prisma/enums";

export const ERA_LABELS: Record<Era, string> = {
  SIXTIES: "Années 60",
  SEVENTIES: "Années 70",
  EIGHTIES: "Années 80",
  NINETIES: "Années 90",
  Y2K: "Années 2000",
  MODERN: "Vintage récent",
};

export const ERAS = Object.keys(ERA_LABELS) as Era[];

export const CONDITION_LABELS: Record<Condition, string> = {
  MINT: "Comme neuf",
  EXCELLENT: "Excellent état",
  VERY_GOOD: "Très bon état",
  GOOD: "Bon état",
  FAIR: "État correct",
};

/** Five dots for mint, one for fair. */
export const CONDITION_SCORE: Record<Condition, number> = {
  MINT: 5,
  EXCELLENT: 4,
  VERY_GOOD: 3,
  GOOD: 2,
  FAIR: 1,
};

export const CONDITION_DESCRIPTIONS: Record<Condition, string> = {
  MINT: "Jamais ou presque jamais portée. Aucune trace d'usure.",
  EXCELLENT: "Portée avec soin. Usure à peine visible.",
  VERY_GOOD: "Portée et bien entretenue. Petites marques, détaillées plus bas.",
  GOOD: "Elle a vécu. Les défauts sont listés honnêtement.",
  FAIR: "Une pièce à caractère, à retoucher. Lisez bien les notes.",
};

export const CONDITIONS = Object.keys(CONDITION_LABELS) as Condition[];

export const SIZES = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "Taille unique",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
] as const;

export type Size = (typeof SIZES)[number];

/** Filterable colours, with a swatch value for the UI. */
export const COLORS = {
  cream: "#efe6d6",
  white: "#fbfaf7",
  black: "#262220",
  grey: "#9a9590",
  brown: "#7a5236",
  camel: "#c19a6b",
  denim: "#5b7391",
  blue: "#3f5f8a",
  green: "#6f7d4f",
  red: "#9e3b32",
  pink: "#d9a3a8",
  purple: "#7c5a83",
  yellow: "#d8b45a",
  orange: "#c2703d",
  multi: "conic-gradient(#c99a9a, #a3b18a, #d8b45a, #5b7391, #c99a9a)",
} as const;

export type Color = keyof typeof COLORS;

/** The colour keys stay in English in the database and the URL; this is what shoppers read. */
export const COLOR_LABELS: Record<Color, string> = {
  cream: "Crème",
  white: "Blanc",
  black: "Noir",
  grey: "Gris",
  brown: "Marron",
  camel: "Camel",
  denim: "Denim",
  blue: "Bleu",
  green: "Vert",
  red: "Rouge",
  pink: "Rose",
  purple: "Violet",
  yellow: "Jaune",
  orange: "Orange",
  multi: "Multicolore",
};

export function colorLabel(color: string): string {
  return COLOR_LABELS[color as Color] ?? color;
}

export const COLOR_NAMES = Object.keys(COLORS) as Color[];

export const SORT_OPTIONS = {
  newest: "Nouveautés d'abord",
  "price-asc": "Prix croissant",
  "price-desc": "Prix décroissant",
} as const;

export type SortOption = keyof typeof SORT_OPTIONS;

export const PAGE_SIZE = 12;

/** "M" -> "Taille M", "38" -> "Pointure 38", "Taille unique" stays as it is. */
export function sizeLabel(size: string): string {
  if (size === "Taille unique") return size;
  return /^\d+$/.test(size) ? `Pointure ${size}` : `Taille ${size}`;
}

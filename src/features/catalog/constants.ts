import type { Condition, Era } from "@/generated/prisma/enums";

export const ERA_LABELS: Record<Era, string> = {
  SIXTIES: "1960s",
  SEVENTIES: "1970s",
  EIGHTIES: "1980s",
  NINETIES: "1990s",
  Y2K: "Y2K",
  MODERN: "Modern vintage",
};

export const ERAS = Object.keys(ERA_LABELS) as Era[];

export const CONDITION_LABELS: Record<Condition, string> = {
  MINT: "Mint",
  EXCELLENT: "Excellent",
  VERY_GOOD: "Very good",
  GOOD: "Good",
  FAIR: "Fair",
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
  MINT: "Unworn or worn once. No signs of wear.",
  EXCELLENT: "Gently loved. Barely-there signs of wear.",
  VERY_GOOD: "Worn and cared for. Minor marks, noted below.",
  GOOD: "Clear signs of a past life. Flaws are listed honestly.",
  FAIR: "A project piece with character. Read the notes.",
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
  "One size",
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

export const COLOR_NAMES = Object.keys(COLORS) as Color[];

export const SORT_OPTIONS = {
  newest: "Newest first",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;

export type SortOption = keyof typeof SORT_OPTIONS;

export const PAGE_SIZE = 12;

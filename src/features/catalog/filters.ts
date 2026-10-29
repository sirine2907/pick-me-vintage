import { z } from "zod";
import { COLOR_NAMES, CONDITIONS, ERAS, SIZES, SORT_OPTIONS, type SortOption } from "./constants";

/**
 * Shop filters live in the URL so they can be shared, bookmarked and
 * navigated with the back button. This module is the single source of truth
 * for parsing and serialising them.
 */

type RawSearchParams = Record<string, string | string[] | undefined>;

function list<T extends z.ZodType<string>>(item: T) {
  return z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value): z.output<T>[] => {
      const values = value === undefined ? [] : Array.isArray(value) ? value : [value];
      // Accept both `?size=S&size=M` and `?size=S,M`; drop anything unknown.
      const cleaned = values
        .flatMap((v) => v.split(","))
        .map((v) => v.trim())
        .filter((v) => v && item.safeParse(v).success);
      return Array.from(new Set(cleaned)) as z.output<T>[];
    });
}

const price = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
  });

const slug = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const shopFiltersSchema = z
  .object({
    category: list(slug),
    size: list(z.enum(SIZES)),
    brand: list(z.string().min(1).max(64)),
    era: list(z.enum(ERAS)),
    condition: list(z.enum(CONDITIONS)),
    color: list(z.enum(COLOR_NAMES)),
    edit: z
      .string()
      .optional()
      .transform((v) => (v && slug.safeParse(v).success ? v : undefined)),
    minPrice: price,
    maxPrice: price,
    q: z
      .string()
      .optional()
      .transform((v) => v?.trim().slice(0, 80) || undefined),
    sort: z
      .string()
      .optional()
      .transform((v): SortOption => (v && v in SORT_OPTIONS ? (v as SortOption) : "newest")),
    sold: z
      .string()
      .optional()
      .transform((v) => v === "1"),
    page: z
      .string()
      .optional()
      .transform((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n > 0 && n < 1000 ? n : 1;
      }),
  })
  .transform((f) => {
    // A reversed range is almost always a typo: swap rather than show nothing.
    if (f.minPrice !== undefined && f.maxPrice !== undefined && f.minPrice > f.maxPrice) {
      return { ...f, minPrice: f.maxPrice, maxPrice: f.minPrice };
    }
    return f;
  });

export type ShopFilters = z.output<typeof shopFiltersSchema>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseShopFilters(params: RawSearchParams): ShopFilters {
  return shopFiltersSchema.parse({
    category: params.category,
    size: params.size,
    brand: params.brand,
    era: params.era,
    condition: params.condition,
    color: params.color,
    edit: first(params.edit),
    minPrice: first(params.minPrice),
    maxPrice: first(params.maxPrice),
    q: first(params.q),
    sort: first(params.sort),
    sold: first(params.sold),
    page: first(params.page),
  });
}

const LIST_KEYS = ["category", "size", "brand", "era", "condition", "color"] as const;

/** Serialise filters back into a stable, minimal query string (no leading `?`). */
export function serializeShopFilters(filters: Partial<ShopFilters>): string {
  const params = new URLSearchParams();
  for (const key of LIST_KEYS) {
    for (const value of [...(filters[key] ?? [])].sort()) params.append(key, value);
  }
  if (filters.edit) params.set("edit", filters.edit);
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.sold) params.set("sold", "1");
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Number of user-facing filters applied (sort and page don't count). */
export function countActiveFilters(filters: ShopFilters): number {
  return (
    LIST_KEYS.reduce((n, key) => n + filters[key].length, 0) +
    (filters.edit ? 1 : 0) +
    (filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0) +
    (filters.q ? 1 : 0) +
    (filters.sold ? 1 : 0)
  );
}

/** Toggle one value of a multi-select filter and reset pagination. */
export function toggleFilterValue(
  filters: ShopFilters,
  key: (typeof LIST_KEYS)[number],
  value: string,
): ShopFilters {
  const current = filters[key] as string[];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  return { ...filters, [key]: next, page: 1 };
}

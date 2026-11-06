"use client";

import { SlidersHorizontalIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatPrice } from "@/lib/money";
import {
  COLOR_LABELS,
  COLOR_NAMES,
  CONDITION_LABELS,
  ERA_LABELS,
  SORT_OPTIONS,
  type SortOption,
  sizeLabel,
} from "../constants";
import { type ShopFilters, countActiveFilters } from "../filters";
import { FilterPanel, type FilterOptions } from "./filter-panel";
import { useShopNavigation } from "./shop-navigation";

type Chip = { key: string; label: string; remove: (f: ShopFilters) => ShopFilters };

function activeChips(filters: ShopFilters, options: FilterOptions, editTitle?: string): Chip[] {
  const chips: Chip[] = [];
  const without = <K extends "category" | "size" | "brand" | "era" | "condition" | "color">(
    key: K,
    value: string,
  ) => ({
    key: `${key}:${value}`,
    remove: (f: ShopFilters) => ({
      ...f,
      [key]: (f[key] as string[]).filter((v) => v !== value),
      page: 1,
    }),
  });

  for (const slug of filters.category) {
    chips.push({
      ...without("category", slug),
      label: options.categories.find((c) => c.slug === slug)?.name ?? slug,
    });
  }
  for (const size of filters.size) chips.push({ ...without("size", size), label: sizeLabel(size) });
  for (const era of filters.era) chips.push({ ...without("era", era), label: ERA_LABELS[era] });
  for (const c of filters.condition)
    chips.push({ ...without("condition", c), label: CONDITION_LABELS[c] });
  for (const color of filters.color) {
    if (COLOR_NAMES.includes(color))
      chips.push({ ...without("color", color), label: COLOR_LABELS[color] });
  }
  for (const brand of filters.brand) chips.push({ ...without("brand", brand), label: brand });
  if (filters.edit) {
    chips.push({
      key: "edit",
      label: editTitle ?? filters.edit,
      remove: (f) => ({ ...f, edit: undefined, page: 1 }),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    chips.push({
      key: "price",
      label: `${formatPrice((filters.minPrice ?? 0) * 1000)} – ${filters.maxPrice !== undefined ? formatPrice(filters.maxPrice * 1000) : "max"}`,
      remove: (f) => ({ ...f, minPrice: undefined, maxPrice: undefined, page: 1 }),
    });
  }
  if (filters.q)
    chips.push({
      key: "q",
      label: `“${filters.q}”`,
      remove: (f) => ({ ...f, q: undefined, page: 1 }),
    });
  if (filters.sold)
    chips.push({
      key: "sold",
      label: "Pièces parties incluses",
      remove: (f) => ({ ...f, sold: false, page: 1 }),
    });
  return chips;
}

export function ShopToolbar({
  total,
  options,
  editTitle,
}: {
  total: number;
  options: FilterOptions;
  editTitle?: string;
}) {
  const { filters, apply } = useShopNavigation();
  const active = countActiveFilters(filters);
  const chips = activeChips(filters, options, editTitle);

  return (
    <div className="mb-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite" data-testid="result-count">
          {total} {total === 1 ? "pièce" : "pièces"}
        </p>
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden" data-testid="open-filters">
                <SlidersHorizontalIcon data-icon="inline-start" />
                Filtres{active > 0 ? ` (${active})` : ""}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-background px-5 pb-8"
            >
              <SheetHeader className="px-0">
                <SheetTitle className="font-heading text-2xl">Filtrer</SheetTitle>
                <SheetDescription>
                  {total} {total === 1 ? "pièce correspond" : "pièces correspondent"} en ce moment.
                </SheetDescription>
              </SheetHeader>
              <FilterPanel options={options} />
            </SheetContent>
          </Sheet>
          <Select
            value={filters.sort}
            onValueChange={(sort) => apply({ ...filters, sort: sort as SortOption, page: 1 })}
          >
            <SelectTrigger
              className="h-11 w-[11.5rem] rounded-full bg-background"
              aria-label="Trier les pièces"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_OPTIONS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Filtres actifs">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                onClick={() => apply(chip.remove(filters))}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-sand px-3 text-sm capitalize transition-colors hover:bg-sand/70"
                aria-label={`Retirer le filtre : ${chip.label}`}
              >
                {chip.label}
                <XIcon className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

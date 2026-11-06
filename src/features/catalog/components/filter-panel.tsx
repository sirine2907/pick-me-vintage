"use client";

import { SearchIcon } from "lucide-react";
import { useId, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  COLORS,
  COLOR_LABELS,
  COLOR_NAMES,
  CONDITIONS,
  CONDITION_LABELS,
  ERAS,
  ERA_LABELS,
  SIZES,
} from "../constants";
import { countActiveFilters, toggleFilterValue } from "../filters";
import { useShopNavigation } from "./shop-navigation";

export type FilterOptions = {
  categories: { slug: string; name: string }[];
  brands: string[];
  maxPrice: number;
};

function Chip({
  pressed,
  onClick,
  children,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-3.5 text-sm transition-colors",
        pressed
          ? "border-ink bg-ink text-cream"
          : "border-border bg-background hover:border-foreground/40",
      )}
    >
      {children}
    </button>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  const id = useId();
  return (
    <div className="flex min-h-9 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}

export function FilterPanel({ options }: { options: FilterOptions }) {
  const { filters, apply } = useShopNavigation();
  const [query, setQuery] = useState(filters.q ?? "");
  const [price, setPrice] = useState<[number, number]>([
    filters.minPrice ?? 0,
    filters.maxPrice ?? options.maxPrice,
  ]);
  const soldId = useId();
  const active = countActiveFilters(filters);

  const sizes = SIZES.filter((s) => !/^\d+$/.test(s));
  const shoeSizes = SIZES.filter((s) => /^\d+$/.test(s));

  return (
    <div className="space-y-2" data-testid="filter-panel">
      <form
        role="search"
        id="search"
        className="relative mb-4 scroll-mt-32"
        onSubmit={(event) => {
          event.preventDefault();
          apply({ ...filters, q: query.trim() || undefined, page: 1 });
        }}
      >
        <Label htmlFor="shop-search" className="sr-only">
          Rechercher dans la boutique
        </Label>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id="shop-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher « jean », « Levi’s »…"
          className="h-11 rounded-full bg-background pl-10"
        />
      </form>

      <div className="flex items-center justify-between gap-3 py-2">
        <Label htmlFor={soldId} className="text-sm font-normal">
          Afficher les pièces déjà parties
        </Label>
        <Switch
          id={soldId}
          checked={filters.sold}
          onCheckedChange={(sold) => apply({ ...filters, sold, page: 1 })}
        />
      </div>

      <Accordion
        type="multiple"
        defaultValue={["category", "size", "era", "price"]}
        className="border-t border-border"
      >
        <AccordionItem value="category">
          <AccordionTrigger>Catégorie</AccordionTrigger>
          <AccordionContent>
            {options.categories.map((c) => (
              <CheckRow
                key={c.slug}
                label={c.name}
                checked={filters.category.includes(c.slug)}
                onChange={() => apply(toggleFilterValue(filters, "category", c.slug))}
              />
            ))}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="size">
          <AccordionTrigger>Taille</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tailles vêtements">
              {sizes.map((size) => (
                <Chip
                  key={size}
                  pressed={filters.size.includes(size)}
                  onClick={() => apply(toggleFilterValue(filters, "size", size))}
                >
                  {size}
                </Chip>
              ))}
            </div>
            <p className="mt-4 mb-2 text-xs text-muted-foreground">Chaussures (EU)</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Pointures">
              {shoeSizes.map((size) => (
                <Chip
                  key={size}
                  label={`EU ${size}`}
                  pressed={filters.size.includes(size)}
                  onClick={() => apply(toggleFilterValue(filters, "size", size))}
                >
                  {size}
                </Chip>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="era">
          <AccordionTrigger>Époque</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Époque">
              {ERAS.map((era) => (
                <Chip
                  key={era}
                  pressed={filters.era.includes(era)}
                  onClick={() => apply(toggleFilterValue(filters, "era", era))}
                >
                  {ERA_LABELS[era]}
                </Chip>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price">
          <AccordionTrigger>Prix</AccordionTrigger>
          <AccordionContent className="px-1">
            <Slider
              min={0}
              max={options.maxPrice}
              step={5}
              value={price}
              thumbLabels={["Prix minimum", "Prix maximum"]}
              onValueChange={(v) => setPrice([v[0], v[1]])}
              onValueCommit={([min, max]) =>
                apply({
                  ...filters,
                  minPrice: min > 0 ? min : undefined,
                  maxPrice: max < options.maxPrice ? max : undefined,
                  page: 1,
                })
              }
              className="mt-3"
            />
            <p
              className="mt-3 flex justify-between text-sm text-muted-foreground"
              aria-live="polite"
            >
              <span>{formatPrice(price[0] * 1000)}</span>
              <span>
                {formatPrice(price[1] * 1000)}
                {price[1] >= options.maxPrice ? "+" : ""}
              </span>
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="condition">
          <AccordionTrigger>État</AccordionTrigger>
          <AccordionContent>
            {CONDITIONS.map((condition) => (
              <CheckRow
                key={condition}
                label={CONDITION_LABELS[condition]}
                checked={filters.condition.includes(condition)}
                onChange={() => apply(toggleFilterValue(filters, "condition", condition))}
              />
            ))}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="color">
          <AccordionTrigger>Couleur</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Couleur">
              {COLOR_NAMES.map((color) => {
                const pressed = filters.color.includes(color);
                return (
                  <button
                    key={color}
                    type="button"
                    aria-pressed={pressed}
                    aria-label={COLOR_LABELS[color]}
                    title={COLOR_LABELS[color]}
                    onClick={() => apply(toggleFilterValue(filters, "color", color))}
                    className={cn(
                      "size-9 rounded-full border border-ink/15 ring-offset-2 ring-offset-background transition",
                      pressed ? "ring-2 ring-ink" : "hover:ring-2 hover:ring-ink/30",
                    )}
                    style={{ background: COLORS[color] }}
                  />
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="brand">
          <AccordionTrigger>Marque</AccordionTrigger>
          <AccordionContent className="max-h-64 overflow-y-auto">
            {options.brands.map((brand) => (
              <CheckRow
                key={brand}
                label={brand}
                checked={filters.brand.includes(brand)}
                onChange={() => apply(toggleFilterValue(filters, "brand", brand))}
              />
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {active > 0 && (
        <Button
          variant="outline"
          className="mt-4 w-full"
          onClick={() => {
            setQuery("");
            setPrice([0, options.maxPrice]);
            apply({
              ...filters,
              category: [],
              size: [],
              brand: [],
              era: [],
              condition: [],
              color: [],
              edit: undefined,
              minPrice: undefined,
              maxPrice: undefined,
              q: undefined,
              sold: false,
              page: 1,
            });
          }}
        >
          Effacer tous les filtres
        </Button>
      )}
    </div>
  );
}

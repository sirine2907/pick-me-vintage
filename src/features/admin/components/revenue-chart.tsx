"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/money";
import type { DailyRevenue } from "../stats";

const dayLabel = new Intl.DateTimeFormat("fr-TN", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * Daily revenue, last 30 days. One series, so one hue and no legend; every
 * bar has a hover/focus tooltip, and the same data is available as a table.
 */
export function RevenueChart({ data }: { data: DailyRevenue[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.millimes));
  // A rounded ceiling so the top gridline reads as a clean number.
  const step = 10 ** Math.max(2, Math.floor(Math.log10(max)));
  const ceiling = Math.ceil(max / step) * step;
  const point = active === null ? null : data[active];

  return (
    <figure className="relative">
      <div className="relative h-48 pl-12">
        {[1, 0.5, 0].map((f) => (
          <div
            key={f}
            className="absolute right-0 left-12 border-t border-border/70"
            style={{ top: `${(1 - f) * 100}%` }}
          >
            <span className="absolute -top-2 -left-12 w-10 text-right text-[0.7rem] text-muted-foreground tabular-nums">
              {formatPrice(ceiling * f)}
            </span>
          </div>
        ))}
        <ul
          className="absolute inset-0 left-12 flex items-end gap-[2px]"
          onMouseLeave={() => setActive(null)}
        >
          {data.map((d, i) => (
            <li key={d.date} className="relative flex h-full flex-1 items-end">
              <button
                type="button"
                className="group flex h-full w-full items-end focus-visible:outline-offset-1"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                aria-label={`${dayLabel.format(new Date(d.date))}: ${formatPrice(d.millimes)} pour ${d.orders} ${d.orders === 1 ? "commande" : "commandes"}`}
              >
                <span
                  className="block w-full rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-80"
                  style={{
                    height: d.millimes ? `max(3px, ${(d.millimes / ceiling) * 100}%)` : "0px",
                  }}
                />
              </button>
            </li>
          ))}
        </ul>
        {point && active !== null && (
          <div
            role="presentation"
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-md ring-1 ring-border"
            style={{ left: `calc(3rem + (100% - 3rem) * ${(active + 0.5) / data.length})` }}
          >
            <p className="font-medium">{dayLabel.format(new Date(point.date))}</p>
            <p className="text-muted-foreground tabular-nums">
              {formatPrice(point.millimes)} · {point.orders}{" "}
              {point.orders === 1 ? "order" : "orders"}
            </p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between pl-12 text-[0.7rem] text-muted-foreground">
        <span>{dayLabel.format(new Date(data[0].date))}</span>
        <span>{dayLabel.format(new Date(data[data.length - 1].date))}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Voir en tableau</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 font-medium">Jour</th>
              <th className="py-1 text-right font-medium">Commandes</th>
              <th className="py-1 text-right font-medium">Encaissé</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.orders > 0)
              .map((d) => (
                <tr key={d.date} className="border-t border-border">
                  <td className="py-1">{dayLabel.format(new Date(d.date))}</td>
                  <td className="py-1 text-right tabular-nums">{d.orders}</td>
                  <td className="py-1 text-right tabular-nums">{formatPrice(d.millimes)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

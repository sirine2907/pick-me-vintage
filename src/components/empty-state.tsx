import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** On-brand empty state: a little bloom, a gentle headline, an optional action. */
export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center",
        className,
      )}
    >
      <BrandMark className="size-10 text-terracotta-deep motion-safe:animate-[spin_18s_linear_infinite]" />
      <h2 className="mt-5 text-2xl sm:text-3xl">{title}</h2>
      {children && <div className="mt-2 max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

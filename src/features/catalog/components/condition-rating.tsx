import type { Condition } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { CONDITION_LABELS, CONDITION_SCORE } from "../constants";

export function ConditionRating({
  condition,
  className,
}: {
  condition: Condition;
  className?: string;
}) {
  const score = CONDITION_SCORE[condition];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-2.5 rounded-full border border-terracotta-deep",
              i < score ? "bg-terracotta-deep" : "bg-transparent",
            )}
          />
        ))}
      </span>
      <span>
        {CONDITION_LABELS[condition]}
        <span className="sr-only">, {score} out of 5</span>
      </span>
    </span>
  );
}

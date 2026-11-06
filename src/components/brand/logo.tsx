import Link from "next/link";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** A clothes hanger with a little heart hanging from it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-6", className)}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M13.6 8.2a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.8v1.2" />
        <path d="M16 13.5 4.6 21.4c-.9.6-.5 2 .6 2h21.6c1.1 0 1.5-1.4.6-2L16 13.5Z" />
      </g>
      <path
        d="M16 28.6s-2.6-1.6-2.6-3.3c0-.9.7-1.5 1.4-1.5.5 0 .9.3 1.2.7.3-.4.7-.7 1.2-.7.8 0 1.4.6 1.4 1.5 0 1.7-2.6 3.3-2.6 3.3Z"
        fill="var(--terracotta)"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2 rounded-md", className)}
      aria-label={`${site.name} — accueil`}
    >
      <BrandMark className="text-ink transition-transform duration-500 group-hover:-rotate-12" />
      <span className="font-heading text-[1.35rem] leading-none font-medium tracking-tight whitespace-nowrap">
        Pick Me Vintage<span className="text-terracotta">.</span>
      </span>
    </Link>
  );
}

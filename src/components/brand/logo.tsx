import Link from "next/link";
import { cn } from "@/lib/utils";

/** A loose, hand-drawn five-petal bloom. */
export function BloomMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-6", className)}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M16 15.5c-1.8-3.6-1.4-8.2.3-10.6 1.8 2.6 2 7-.3 10.6Z" />
        <path d="M16.4 16c3.2-2.6 7.7-3 10.4-1.8-2.2 2.4-6.6 3.4-10.4 1.8Z" />
        <path d="M16.2 16.6c2.8 2.9 3.8 7.2 3 10-2.7-1.6-4.3-5.8-3-10Z" />
        <path d="M15.6 16.6c-1.1 3.9-4.4 6.9-7.3 7.3.5-3.1 3.6-6.4 7.3-7.3Z" />
        <path d="M15.5 16c-3.9.6-8-1.3-9.6-3.7 3-.8 7.2.9 9.6 3.7Z" />
      </g>
      <circle cx="16" cy="16" r="1.9" fill="var(--terracotta)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2 rounded-md", className)}
      aria-label="Second Bloom — home"
    >
      <BloomMark className="text-ink transition-transform duration-500 group-hover:rotate-[24deg]" />
      <span className="font-heading text-[1.35rem] leading-none font-medium tracking-tight whitespace-nowrap">
        Second Bloom<span className="text-terracotta">.</span>
      </span>
    </Link>
  );
}

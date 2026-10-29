import Link from "next/link";
import { BloomMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <BloomMark className="size-14 text-terracotta-deep motion-safe:animate-[spin_20s_linear_infinite]" />
      <p className="eyebrow mt-8">Error 404</p>
      <h1 className="mt-3 text-5xl">This one found a home</h1>
      <p className="mt-4 text-muted-foreground">
        …or it never existed. Either way, the page you were looking for isn&apos;t on the rail.
        Every piece here is one of a kind, so links to sold or removed pieces can go quiet.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/shop">Browse what&apos;s available</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}

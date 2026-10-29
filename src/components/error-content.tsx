"use client";

import { RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { BloomMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function ErrorContent({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center"
      role="alert"
    >
      <BloomMark className="size-14 text-terracotta-deep" />
      <h1 className="mt-8 text-4xl sm:text-5xl">A loose thread</h1>
      <p className="mt-4 text-muted-foreground">
        Something snagged on our side. Your bag is safe, and any pieces you&apos;re holding are
        still yours for now. Give it another try.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted-foreground">Reference: {error.digest}</p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" /> Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}

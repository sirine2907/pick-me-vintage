"use client";

import { ErrorContent } from "@/components/error-content";

export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorContent {...props} />;
}

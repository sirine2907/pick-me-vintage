import { ArrowUpRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminNav, AdminNavFallback } from "@/features/admin/components/admin-nav";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Pick Me Vintage" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell. The layout checks the role before rendering anything, and
 * every admin page and server action checks it again (layouts and pages
 * render in parallel, so the layout alone is not a security boundary).
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="border-b border-border bg-card px-4 py-4 lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
        <div className="lg:sticky lg:top-6">
          <div className="mb-4 flex items-center justify-between gap-2 lg:mb-8 lg:flex-col lg:items-start">
            <Logo />
            <span className="rounded-full bg-sage/40 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wider uppercase">
              Admin
            </span>
          </div>
          <nav aria-label="Admin">
            <Suspense fallback={<AdminNavFallback />}>
              <AdminNav />
            </Suspense>
          </nav>
          <div className="mt-8 hidden items-center justify-between lg:flex">
            <Link href="/" className="link-hand inline-flex items-center gap-1 text-sm">
              Voir le site <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

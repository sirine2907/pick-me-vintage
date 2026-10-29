import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { ProductForm } from "@/features/admin/products/product-form";
import { emptyProductValues, getProductFormOptions } from "@/features/admin/products/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/products" className="link-hand text-sm text-muted-foreground">
        ← Products
      </Link>
      <div className="mt-3">
        <AdminPageHeader
          title="New product"
          description="Measure it, grade it honestly, give it a story."
        />
      </div>
      <Suspense fallback={<Skeleton className="h-[40rem] rounded-2xl" />}>
        <NewProductForm />
      </Suspense>
    </>
  );
}

async function NewProductForm() {
  await requireAdmin();
  const options = await getProductFormOptions();
  return <ProductForm defaultValues={emptyProductValues} {...options} />;
}

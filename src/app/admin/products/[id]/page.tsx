import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { DeleteProductButton } from "@/features/admin/products/delete-button";
import { ProductForm } from "@/features/admin/products/product-form";
import { getProductForEdit, getProductFormOptions } from "@/features/admin/products/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Modifier la pièce" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <>
      <Link href="/admin/products" className="link-hand text-sm text-muted-foreground">
        ← Products
      </Link>
      <Suspense fallback={<Skeleton className="mt-4 h-[40rem] rounded-2xl" />}>
        {params.then(({ id }) => (
          <EditProduct id={id} />
        ))}
      </Suspense>
    </>
  );
}

async function EditProduct({ id }: { id: string }) {
  await requireAdmin();
  const [data, options] = await Promise.all([getProductForEdit(id), getProductFormOptions()]);
  if (!data) notFound();
  return (
    <>
      <div className="mt-3">
        <AdminPageHeader
          title={data.product.title}
          actions={
            <>
              <Button asChild variant="outline">
                <Link href={`/products/${data.product.slug}`} target="_blank">
                  Voir sur le site <ExternalLinkIcon data-icon="inline-end" />
                </Link>
              </Button>
              <DeleteProductButton id={data.product.id} title={data.product.title} />
            </>
          }
        />
      </div>
      <ProductForm
        productId={data.product.id}
        defaultValues={data.values}
        existingImages={data.images}
        {...options}
      />
    </>
  );
}

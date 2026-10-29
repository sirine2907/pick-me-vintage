import { connection } from "next/server";
import { getCurrentUser } from "@/features/auth/session";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getNewArrivals, getWishlistIds } from "@/features/catalog/queries";

export async function NewArrivals() {
  await connection();
  const [products, user] = await Promise.all([getNewArrivals(8), getCurrentUser()]);
  const wishlist = await getWishlistIds(user?.id);
  return <ProductGrid products={products} wishlist={wishlist} className="lg:grid-cols-4" />;
}

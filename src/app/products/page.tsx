import { getProductsData } from "@/lib/data-store";
import { ProductsCatalog } from "@/components/products/ProductsCatalog";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const { categories, products } = await getProductsData();
  return <ProductsCatalog categories={categories} products={products} />;
}

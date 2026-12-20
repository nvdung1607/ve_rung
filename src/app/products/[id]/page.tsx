import { notFound } from "next/navigation";
import { getProductById, getSiteSettings } from "@/lib/data-store";
import { ProductDetailView } from "@/components/products/ProductDetailView";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, settings] = await Promise.all([
    getProductById(id),
    getSiteSettings(),
  ]);

  if (!product) notFound();

  return <ProductDetailView product={product} settings={settings} />;
}

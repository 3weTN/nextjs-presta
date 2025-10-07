import { notFound } from "next/navigation";
import ProductGallery from "@/components/products/product-gallery";
import ProductPurchasePanel from "@/components/products/product-purchase-panel";
import { fetchProductById } from "@/lib/prestashop";

interface ProductPageProps {
  params: { productId: string } | Promise<{ productId: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const resolvedParams = await params;
  const id = Number.parseInt(resolvedParams.productId, 10);
  if (Number.isNaN(id)) {
    notFound();
  }

  const product = await fetchProductById(id);
  if (!product) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-12">
      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery name={product.name} coverImage={product.coverImage} images={product.images} />
        <div className="flex flex-col gap-6">
          <div className="space-y-3">
            <p className="text-sm uppercase tracking-[0.3em] text-zinc-400">Product</p>
            <h1 className="text-4xl font-semibold text-zinc-900">{product.name}</h1>
            {product.shortDescription ? (
              <p className="text-base text-zinc-600">{product.shortDescription}</p>
            ) : null}
          </div>
          <ProductPurchasePanel
            productId={product.id}
            variants={product.variants}
            priceWithTax={product.priceWithTax}
            stockQuantity={product.stockQuantity}
          />
        </div>
      </div>

      {product.description ? (
        <section className="space-y-3 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-zinc-900">Product details</h2>
          <div className="space-y-4 text-sm leading-6 text-zinc-600" dangerouslySetInnerHTML={{ __html: product.description }} />
        </section>
      ) : null}
    </div>
  );
}

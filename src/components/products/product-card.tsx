import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import AddToCartButton from "../cart/add-to-cart-button";
import { formatCurrency } from "@/lib/format";

interface ProductCardProps {
  product: Product;
}



export default function ProductCard({ product }: ProductCardProps) {
  const price = formatCurrency(product.priceWithTax);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/products/${product.id}`} className="relative block aspect-[4/5] bg-zinc-50">
        {product.coverImage ? (
          <Image
            src={product.coverImage}
            alt={product.name}
            fill
            className="h-full w-full object-cover"
            sizes="(min-width: 1024px) 250px, 50vw"
            priority={false}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-sm text-zinc-500">
            No image available
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <Link href={`/products/${product.id}`} className="text-base font-semibold text-zinc-900">
            {product.name}
          </Link>
          {product.shortDescription ? (
            <p className="line-clamp-2 text-sm text-zinc-500">{product.shortDescription}</p>
          ) : null}
        </div>
        <div className="mt-auto flex items-center justify-between">
          <span className="text-lg font-bold text-zinc-900">{price}</span>
          <AddToCartButton
            productId={product.id}
            variantId={product.variants[0]?.id}
            productSummary={{
              name: product.name,
              image: product.coverImage ?? product.images[0]?.url ?? null,
              priceWithTax: product.priceWithTax,
              priceWithoutTax: product.priceWithoutTax,
            }}
          />
        </div>
      </div>
    </div>
  );
}


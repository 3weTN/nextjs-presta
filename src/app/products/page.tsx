import Link from "next/link";
import ProductGrid from "@/components/products/product-grid";
import { fetchProducts } from "@/lib/prestashop";

interface ProductsPageProps {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const searchParam = Array.isArray(searchParams.search)
    ? searchParams.search[0]
    : searchParams.search;
  const pageParam = Array.isArray(searchParams.page) ? searchParams.page[0] : searchParams.page;
  const page = pageParam ? Number.parseInt(pageParam, 10) : 1;
  const search = searchParam?.trim();

  const products = await fetchProducts({ search: search || undefined, page, pageSize: 12 });

  return (
    <div className="flex flex-col gap-12">
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.4em] text-zinc-400">Catalog</p>
            <h1 className="text-4xl font-semibold text-zinc-900">Products</h1>
            {search ? (
              <p className="text-sm text-zinc-500">Showing results for “{search}”.</p>
            ) : (
              <p className="text-sm text-zinc-500">Browse every product exposed by your PrestaShop backend.</p>
            )}
          </div>
          {search ? (
            <Link href="/products" className="text-sm text-zinc-500 hover:text-zinc-900">
              Clear search
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-6">
        <ProductGrid
          products={products}
          emptyMessage={search ? "No products matched your search." : "No products have been published yet."}
        />
      </section>
    </div>
  );
}

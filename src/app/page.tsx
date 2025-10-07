import Link from "next/link";
import ProductGrid from "@/components/products/product-grid";
import { fetchCategories, fetchProducts } from "@/lib/prestashop";

export default async function HomePage() {
  const [categories, products] = await Promise.all([
    fetchCategories(),
    fetchProducts({ pageSize: 9 }),
  ]);

  return (
    <div className="flex flex-col gap-16">
      <section className="rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700 px-8 py-16 text-white shadow-xl">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm uppercase tracking-[0.4em] text-zinc-300">PrestaShop headless</p>
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
              Launch a lightning-fast commerce experience powered by PrestaShop
            </h1>
            <p className="text-lg text-zinc-200">
              Browse curated collections, manage your cart, and checkout securely with real PrestaShop data.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-900 shadow-md transition hover:-translate-y-0.5 hover:bg-zinc-200"
          >
            Explore products
          </Link>
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
          {categories.slice(0, 8).map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.id}`}
              className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-wide transition hover:bg-white/20"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-zinc-900">Featured products</h2>
          <Link href="/products" className="text-sm font-medium text-zinc-500 hover:text-zinc-900">
            View all
          </Link>
        </div>
        <ProductGrid
          products={products}
          emptyMessage="No products are available yet. Configure your PrestaShop catalog to get started."
        />
      </section>
    </div>
  );
}

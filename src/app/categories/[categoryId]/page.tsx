import { notFound } from "next/navigation";
import ProductGrid from "@/components/products/product-grid";
import { fetchCategoryById, fetchProducts } from "@/lib/prestashop";

interface CategoryPageProps {
  params: { categoryId: string } | Promise<{ categoryId: string }>;
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const resolvedParams = await params;
  const id = Number.parseInt(resolvedParams.categoryId, 10);

  if (Number.isNaN(id)) {
    notFound();
  }

  const [category, products] = await Promise.all([
    fetchCategoryById(id),
    fetchProducts({ categoryId: id, pageSize: 12 }),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-12">
      <section className="space-y-4">
        <p className="text-sm font-medium uppercase tracking-[0.4em] text-zinc-400">Category</p>
        <h1 className="text-4xl font-semibold text-zinc-900">{category.name}</h1>
        {category.description ? (
          <p className="max-w-3xl text-base text-zinc-600">{category.description}</p>
        ) : null}
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-zinc-900">Products</h2>
        <ProductGrid
          products={products}
          emptyMessage="No products are assigned to this category yet."
        />
      </section>
    </div>
  );
}

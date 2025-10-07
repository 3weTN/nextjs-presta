import Link from "next/link";
import Image from "next/image";
import { fetchCategories } from "@/lib/prestashop";

export default async function CategoriesPage() {
  const categories = await fetchCategories();

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-zinc-900">Shop by category</h1>
        <p className="text-sm text-zinc-500">
          Discover the full catalog of categories exposed by your PrestaShop instance.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/categories/${category.id}`}
            className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="relative h-44 bg-zinc-100">
              {category.image ? (
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 320px, 100vw"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                  No image available
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h2 className="text-lg font-semibold text-zinc-900">{category.name}</h2>
              {category.description ? (
                <p className="line-clamp-2 text-sm text-zinc-500">{category.description}</p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

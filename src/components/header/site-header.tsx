import Link from "next/link";
import type { Category } from "@/lib/types";
import CartButton from "../cart/cart-button";
import SearchBar from "../ui/search-bar";

interface SiteHeaderProps {
  categories: Category[];
}

export default function SiteHeader({ categories }: SiteHeaderProps) {
  return (
    <header className="border-b border-zinc-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-xl font-semibold tracking-tight text-zinc-900">
            PrestaShop Storefront
          </Link>
          <nav className="hidden gap-4 text-sm font-medium text-zinc-600 md:flex">
            {categories.slice(0, 6).map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.id}`}
                className="rounded-full px-3 py-1 transition hover:bg-zinc-100 hover:text-zinc-900"
              >
                {category.name}
              </Link>
            ))}
            {categories.length > 6 ? (
              <Link
                href="/categories"
                className="rounded-full px-3 py-1 transition hover:bg-zinc-100 hover:text-zinc-900"
              >
                All categories
              </Link>
            ) : null}
          </nav>
        </div>
        <div className="flex flex-1 items-center justify-end gap-4">
          <SearchBar />
          <CartButton />
        </div>
      </div>
    </header>
  );
}

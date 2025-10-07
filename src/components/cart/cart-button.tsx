"use client";

import Link from "next/link";
import useCart from "@/hooks/use-cart";
import { formatCurrency } from "@/lib/format";

export default function CartButton() {
  const { data, loading } = useCart();

  const itemCount = data?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;
  const subtotal = data?.totalProductsWithTax ?? 0;
  const formattedSubtotal = formatCurrency(subtotal);

  return (
    <Link
      href="/cart"
      className="flex items-center gap-2 rounded-full border border-zinc-200 px-3 py-1 text-sm font-medium text-zinc-700 transition hover:border-zinc-400"
    >
      <span>Cart</span>
      <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-white">
        {loading ? "..." : itemCount}
      </span>
      {itemCount > 0 ? (
        <span className="text-xs text-zinc-500">{formattedSubtotal}</span>
      ) : null}
    </Link>
  );
}


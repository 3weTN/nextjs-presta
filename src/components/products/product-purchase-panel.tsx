"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { addToCart } from "@/actions/cart";
import useCart from "@/hooks/use-cart";
import type { ProductVariant } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

interface ProductPurchasePanelProps {
  productId: number;
  variants: ProductVariant[];
  priceWithTax: number;
  stockQuantity: number;
}

export default function ProductPurchasePanel({
  productId,
  variants,
  priceWithTax,
  stockQuantity,
}: ProductPurchasePanelProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<number | undefined>(
    variants.length > 0 ? variants[0]?.id : undefined,
  );
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const { mutate, refresh } = useCart(false);

  const selectedVariant = useMemo(
    () => variants.find((variant) => variant.id === selectedVariantId),
    [variants, selectedVariantId],
  );

  const displayPrice = formatCurrency(selectedVariant?.priceWithTax ?? priceWithTax);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    if (quantity <= 0) {
      setMessage("Quantity must be at least 1.");
      return;
    }

    if (variants.length > 0 && !selectedVariantId) {
      setMessage("Please select a variant before adding to cart.");
      return;
    }

    startTransition(async () => {
      try {
        const updatedCart = await addToCart({
          productId,
          variantId: selectedVariantId,
          quantity,
        });
        mutate(() => updatedCart);
        refresh();
        setMessage("Added to cart!");
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Unknown error";
        setMessage(`Failed to add to cart: ${detail}`);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-zinc-400">Price</p>
        <p className="text-3xl font-semibold text-zinc-900">{displayPrice}</p>
      </div>

      {variants.length > 0 ? (
        <label className="flex flex-col gap-2 text-sm text-zinc-700">
          Variant
          <select
            value={selectedVariantId}
            onChange={(event) => setSelectedVariantId(Number.parseInt(event.target.value, 10))}
            className="rounded-xl border border-zinc-200 px-3 py-2"
          >
            {variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.name} · {formatCurrency(variant.priceWithTax)}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="flex flex-col gap-2 text-sm text-zinc-700">
        Quantity
        <input
          type="number"
          min={1}
          max={stockQuantity || undefined}
          value={quantity}
          onChange={(event) => setQuantity(Number.parseInt(event.target.value, 10) || 1)}
          className="w-28 rounded-xl border border-zinc-200 px-3 py-2"
        />
        {stockQuantity ? (
          <span className="text-xs text-zinc-500">{stockQuantity} in stock</span>
        ) : null}
      </label>

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Adding..." : "Add to cart"}
      </button>

      {message ? <p className="text-sm text-zinc-500">{message}</p> : null}
    </form>
  );
}


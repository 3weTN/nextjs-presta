"use client";

import { addToCart } from "@/actions/cart";
import useCart from "@/hooks/use-cart";
import { useTransition } from "react";

interface AddToCartButtonProps {
  productId: number;
  variantId?: number;
  quantity?: number;
}

export default function AddToCartButton({
  productId,
  variantId,
  quantity = 1,
}: AddToCartButtonProps) {
  const [pending, startTransition] = useTransition();
  const { mutate, refresh } = useCart(false);

  const handleClick = () => {
    startTransition(async () => {
      const updatedCart = await addToCart({ productId, variantId, quantity });
      mutate(() => updatedCart);
      refresh();
      // notify other components (like header) to refresh their cart state
      window.dispatchEvent(new Event("cart:updated"));
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Adding..." : "Add to cart"}
    </button>
  );
}

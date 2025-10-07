"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { removeFromCart, setCartItemQuantity } from "@/actions/cart";
import useCart from "@/hooks/use-cart";
import type { Cart, CartItem } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

interface CartViewProps {
  initialCart: Cart | null;
}

function formatMoney(amount: number) {
  return formatCurrency(amount);
}

export default function CartView({ initialCart }: CartViewProps) {
  const autoFetch = !initialCart;
  const { data: cart, loading, mutate, refresh } = useCart(autoFetch, initialCart);
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleQuantityChange = (item: CartItem, quantity: number) => {
    startTransition(async () => {
      let snapshot: Cart | null = null;
      mutate((previous) => {
        snapshot = previous;
        if (!previous) {
          return previous;
        }
        const items = previous.items.map((entry) =>
          entry.productId === item.productId && entry.variantId === item.variantId
            ? {
                ...entry,
                quantity,
                totalWithTax: entry.priceWithTax * quantity,
                totalWithoutTax: entry.priceWithoutTax * quantity,
              }
            : entry,
        );
        const totalProductsWithTax = items.reduce((total, entry) => total + entry.totalWithTax, 0);
        const totalProductsWithoutTax = items.reduce((total, entry) => total + entry.totalWithoutTax, 0);
        return {
          ...previous,
          items,
          totalProductsWithTax,
          totalProductsWithoutTax,
          totalPaidWithTax: totalProductsWithTax + previous.totalShippingWithTax,
          totalPaidWithoutTax: totalProductsWithoutTax + previous.totalShippingWithoutTax,
        };
      });

      try {
        await setCartItemQuantity({
          productId: item.productId,
          variantId: item.variantId,
          quantity,
        });
        setErrorMessage(null);
        refresh();
      } catch (error) {
        console.error("Failed to update cart quantity", error);
        setErrorMessage("We could not update the cart. Please try again.");
        const fallback = snapshot;
        mutate(() => fallback);
        refresh();
      }
    });
  };

  const handleRemove = (item: CartItem) => {
    startTransition(async () => {
      let snapshot: Cart | null = null;
      mutate((previous) => {
        snapshot = previous;
        if (!previous) {
          return previous;
        }
        const items = previous.items.filter(
          (entry) => !(entry.productId === item.productId && entry.variantId === item.variantId),
        );
        if (items.length === 0) {
          return null;
        }
        const totalProductsWithTax = items.reduce((total, entry) => total + entry.totalWithTax, 0);
        const totalProductsWithoutTax = items.reduce((total, entry) => total + entry.totalWithoutTax, 0);
        return {
          ...previous,
          items,
          totalProductsWithTax,
          totalProductsWithoutTax,
          totalPaidWithTax: totalProductsWithTax + previous.totalShippingWithTax,
          totalPaidWithoutTax: totalProductsWithoutTax + previous.totalShippingWithoutTax,
        };
      });

      try {
        await removeFromCart(item.productId, item.variantId);
        setErrorMessage(null);
        refresh();
      } catch (error) {
        console.error("Failed to remove cart item", error);
        setErrorMessage("We could not remove that item. Please try again.");
        const fallback = snapshot;
        mutate(() => fallback);
        refresh();
      }
    });
  };

  if (loading && !cart) {
    return <p className="text-sm text-zinc-500">Loading cart...</p>;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-12 text-center">
        <p className="text-lg font-semibold text-zinc-900">Your cart is empty</p>
        <p className="mt-2 text-sm text-zinc-500">Start by exploring the catalog and adding products.</p>
        <Link
          href="/products"
          className="mt-6 inline-flex items-center rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-zinc-900">Cart ({itemCount})</h2>
        </header>
        {errorMessage ? <p className="text-sm text-red-500">{errorMessage}</p> : null}
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div key={`${item.productId}-${item.variantId ?? "base"}`} className="flex items-center gap-4 border-b border-zinc-100 pb-4 last:border-none">
              <div className="relative h-24 w-24 overflow-hidden rounded-2xl bg-zinc-100">
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                    No image
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <Link href={`/products/${item.productId}`} className="text-sm font-semibold text-zinc-900">
                  {item.name}
                </Link>
                {item.variantId ? (
                  <span className="text-xs text-zinc-500">Variant #{item.variantId}</span>
                ) : null}
                <div className="mt-2 flex items-center gap-3 text-sm text-zinc-500">
                  <label className="flex items-center gap-2">
                    Qty
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(event) => handleQuantityChange(item, Number.parseInt(event.target.value, 10) || 1)}
                      className="w-20 rounded-lg border border-zinc-200 px-2 py-1 text-sm"
                      disabled={pending}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    className="text-xs text-red-500 hover:text-red-600"
                    disabled={pending}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className="text-right text-sm font-semibold text-zinc-900">
                <p>{formatMoney(item.priceWithTax)}</p>
                <p className="text-xs text-zinc-500">Total {formatMoney(item.totalWithTax)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-zinc-900">Order summary</h3>
          <div className="flex items-center justify-between text-sm text-zinc-500">
            <span>Subtotal</span>
            <span>{formatMoney(cart.totalProductsWithTax)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-zinc-500">
            <span>Shipping</span>
            <span>{cart.totalShippingWithTax > 0 ? formatMoney(cart.totalShippingWithTax) : "Calculated at checkout"}</span>
          </div>
          <div className="flex items-center justify-between border-t border-zinc-100 pt-4 text-base font-semibold text-zinc-900">
            <span>Total</span>
            <span>{formatMoney(cart.totalPaidWithTax || cart.totalProductsWithTax + cart.totalShippingWithTax)}</span>
          </div>
        </div>
        <Link
          href="/checkout"
          className="inline-flex w-full items-center justify-center rounded-full bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700"
        >
          Proceed to checkout
        </Link>
      </aside>
    </div>
  );
}


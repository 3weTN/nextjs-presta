"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Cart, CartItem } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

interface ProductSummaryDetail {
  name?: string;
  image?: string | null;
  priceWithTax?: number;
  priceWithoutTax?: number;
}

interface CartAddedEventDetail {
  cart: Cart;
  productId: number;
  variantId?: number;
  quantity: number;
  productSummary?: ProductSummaryDetail;
}

type ModalState = CartAddedEventDetail;

function findItem(
  cart: Cart,
  productId: number,
  variantId?: number
): CartItem | undefined {
  return cart.items.find((item) => {
    const matchesProduct = item.productId === productId;
    const matchesVariant =
      (variantId ?? undefined) === (item.variantId ?? undefined);
    return matchesProduct && matchesVariant;
  });
}

export default function CartAddModal() {
  const [state, setState] = useState<ModalState | null>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<CartAddedEventDetail>;
      if (!custom.detail) {
        return;
      }
      setState(custom.detail);
    };

    window.addEventListener("cart:added", handler as EventListener);
    return () => {
      window.removeEventListener("cart:added", handler as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!state) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setState(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state]);

  const close = () => setState(null);

  const optionalData = useMemo(() => {
    if (!state) {
      return null;
    }
    const { cart, productId, variantId, quantity, productSummary } = state;
    const item = findItem(cart, productId, variantId);
    const itemCount = cart.items.reduce(
      (total, current) => total + current.quantity,
      0
    );

    const totalsProducts = cart.totalProductsWithTax;
    const totalsShipping = cart.totalShippingWithTax;
    const totalsTotal =
      cart.totalPaidWithTax ||
      cart.totalProductsWithTax + cart.totalShippingWithTax;

    const unitPrice =
      item?.priceWithTax ??
      item?.priceWithoutTax ??
      productSummary?.priceWithTax ??
      productSummary?.priceWithoutTax ??
      0;

    const displayName = item?.name ?? productSummary?.name ?? "Cart updated";
    const displayImage = item?.image ?? productSummary?.image ?? null;

    return {
      item,
      quantityAdded: quantity,
      itemCount,
      displayName,
      displayImage,
      unitPriceLabel: formatCurrency(unitPrice),
      productsLabel: formatCurrency(totalsProducts),
      shippingLabel:
        totalsShipping > 0 ? formatCurrency(totalsShipping) : "Free",
      totalLabel: formatCurrency(totalsTotal),
    };
  }, [state]);

  if (!state || !optionalData) {
    return null;
  }

  const { variantId } = state;
  const {
    item,
    itemCount,
    productsLabel,
    shippingLabel,
    totalLabel,
    unitPriceLabel,
    quantityAdded,
    displayName,
    displayImage,
  } = optionalData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl">
        <header className="flex items-center justify-between rounded-t-3xl bg-zinc-900 px-6 py-4 text-white">
          <p className="font-semibold">Product added to cart successfully</p>
          <button
            type="button"
            onClick={close}
            className="rounded-full p-1 transition hover:bg-white/15"
            aria-label="Close"
          >
            ×
          </button>
        </header>
        <div className="grid gap-6 px-6 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex gap-4">
            {displayImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayImage}
                alt={displayName}
                className="h-24 w-24 rounded-2xl border border-zinc-200 object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-zinc-300 text-xs text-zinc-400">
                No image
              </div>
            )}
            <div className="space-y-1 text-sm text-zinc-700">
              <p className="font-semibold text-zinc-900">{displayName}</p>
              <p>{unitPriceLabel}</p>
              <p>Quantity: {item?.quantity ?? quantityAdded}</p>
              {variantId !== undefined && (
                <p className="text-xs text-zinc-500">Variant ID: {variantId}</p>
              )}
            </div>
          </div>

          <div className="space-y-2 text-sm text-zinc-700">
            <p className="font-semibold text-zinc-900">
              There {itemCount === 1 ? "is" : "are"} {itemCount} item
              {itemCount === 1 ? "" : "s"} in your cart.
            </p>
            <div className="flex justify-between">
              <span>Total products:</span>
              <span className="font-medium text-zinc-900">
                {productsLabel}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Shipping:</span>
              <span className="font-medium text-zinc-900">
                {shippingLabel}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total:</span>
              <span className="font-semibold text-zinc-900">{totalLabel}</span>
            </div>
          </div>
        </div>

        <footer className="flex flex-col gap-3 rounded-b-3xl bg-zinc-50 px-6 py-4 text-sm font-semibold text-zinc-900 md:flex-row md:justify-end">
          <button
            type="button"
            onClick={() => {
              close();
              router.refresh();
            }}
            className="w-full rounded-full border border-zinc-200 px-5 py-3 text-center transition hover:border-zinc-400 md:w-auto"
          >
            Continue shopping
          </button>
          <Link
            href="/checkout"
            onClick={() => setState(null)}
            className="w-full rounded-full bg-zinc-900 px-5 py-3 text-center text-white transition hover:bg-zinc-700 md:w-auto"
          >
            Checkout
          </Link>
        </footer>
      </div>
    </div>
  );
}

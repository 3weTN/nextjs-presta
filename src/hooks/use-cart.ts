"use client";

import type { Cart } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

interface CartState {
  data: Cart | null;
  loading: boolean;
  error: string | null;
}

export default function useCart(
  autoFetch = true,
  initialData: Cart | null = null
) {
  const [state, setState] = useState<CartState>({
    data: initialData,
    loading: autoFetch && !initialData,
    error: null,
  });

  const fetchCart = useCallback(async () => {
    setState((previous) => ({ ...previous, loading: true, error: null }));
    try {
      const response = await fetch("/api/cart", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      const payload = await response.json();
      setState({ data: payload.cart ?? null, loading: false, error: null });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setState({ data: null, loading: false, error: message });
    }
  }, []);

  const mutate = useCallback(
    (updater: (previous: Cart | null) => Cart | null) => {
      setState((previous) => ({
        ...previous,
        data: updater(previous.data),
      }));
    },
    []
  );

  useEffect(() => {
    if (!autoFetch) {
      return;
    }
    fetchCart();
  }, [autoFetch, fetchCart]);

  // Listen for global cart updates to refresh all hook instances
  useEffect(() => {
    const handler = () => {
      fetchCart();
    };
    window.addEventListener("cart:updated", handler);
    return () => window.removeEventListener("cart:updated", handler);
  }, [fetchCart]);

  return {
    ...state,
    refresh: fetchCart,
    mutate,
  };
}

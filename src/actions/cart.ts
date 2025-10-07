"use server";

import { revalidatePath } from "next/cache";
import type { Cart } from "@/lib/types";
import { getCartController } from "@/container/cart";

interface ModifyCartInput {
  productId: number;
  variantId?: number;
  quantity?: number;
}

export async function getCart(): Promise<Cart | null> {
  return getCartController().fetchCurrent();
}

export async function addToCart(input: ModifyCartInput): Promise<Cart> {
  const cart = await getCartController().addToCart(input);
  revalidatePath("/cart");
  return cart;
}

export async function setCartItemQuantity(input: ModifyCartInput): Promise<Cart> {
  const cart = await getCartController().setCartItemQuantity(input);
  revalidatePath("/cart");
  return cart;
}

export async function removeFromCart(
  productId: number,
  variantId?: number
): Promise<Cart | null> {
  const cart = await getCartController().removeFromCart(productId, variantId);
  revalidatePath("/cart");
  return cart;
}

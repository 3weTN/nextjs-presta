"use server";

import { revalidatePath } from "next/cache";
import { getCartIdFromCookies, setCartIdCookie, clearCartCookie } from "@/lib/cart-cookie";
import {
  addCartItem as addCartItemApi,
  createCart,
  fetchCart,
  removeCartItem as removeCartItemApi,
  setCartItemQuantity as setCartItemQuantityApi,
} from "@/lib/prestashop";
import type { Cart } from "@/lib/types";

export async function getCart(): Promise<Cart | null> {
  const existingId = await getCartIdFromCookies();
  if (!existingId) {
    return null;
  }
  const cart = await fetchCart(existingId);
  if (!cart) {
    await clearCartCookie();
    return null;
  }
  return cart;
}

interface ModifyCartInput {
  productId: number;
  variantId?: number;
  quantity?: number;
}

export async function addToCart({ productId, variantId, quantity = 1 }: ModifyCartInput): Promise<Cart> {
  const existingId = await getCartIdFromCookies();

  if (existingId) {
    const cart = await addCartItemApi({ cartId: existingId, productId, variantId, quantity });
    await setCartIdCookie(cart.id);
    revalidatePath("/cart");
    return cart;
  }

  const newCartId = await createCart({}, [
    { productId, variantId, quantity, addressDeliveryId: 0 },
  ]);
  await setCartIdCookie(newCartId);
  const cart = await fetchCart(newCartId);
  if (!cart) {
    throw new Error("Failed to load cart after creation.");
  }
  revalidatePath("/cart");
  return cart;
}

export async function setCartItemQuantity({ productId, variantId, quantity = 1 }: ModifyCartInput): Promise<Cart> {
  const cartId = await getCartIdFromCookies();
  if (!cartId) {
    throw new Error("Cannot update quantity without an active cart.");
  }
  try {
    const cart = await setCartItemQuantityApi({ cartId, productId, variantId, quantity });
    await setCartIdCookie(cart.id);
    revalidatePath("/cart");
    return cart;
  } catch (error) {
    if (error instanceof Error && "status" in error && (error as { status: number }).status === 404) {
      await clearCartCookie();
      throw new Error("Cart not found. It may have been cleared.");
    }
    throw error;
  }
}

export async function removeFromCart(productId: number, variantId?: number): Promise<Cart | null> {
  const cartId = await getCartIdFromCookies();
  if (!cartId) {
    return null;
  }
  const cart = await removeCartItemApi(cartId, productId, variantId);
  if (!cart || cart.items.length === 0) {
    await clearCartCookie();
  } else {
    await setCartIdCookie(cart.id);
  }
  revalidatePath("/cart");
  return cart;
}

import { NextResponse } from "next/server";
import { getCartIdFromCookies, clearCartCookie } from "@/lib/cart-cookie";
import { fetchCart } from "@/lib/prestashop";

export async function GET() {
  try {
    const cartId = await getCartIdFromCookies();
    if (!cartId) {
      return NextResponse.json({ cart: null });
    }
    const cart = await fetchCart(cartId);
    if (!cart) {
      await clearCartCookie();
      return NextResponse.json({ cart: null });
    }
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Failed to load cart", error);
    return NextResponse.json({ cart: null, error: "Unable to load cart" }, { status: 500 });
  }
}

export async function POST() {
  try {
    const existingId = await getCartIdFromCookies();
    if (!existingId) {
      return NextResponse.json({ cart: null });
    }
    const cart = await fetchCart(existingId);
    if (!cart) {
      await clearCartCookie();
      return NextResponse.json({ cart: null });
    }
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Failed to initialize cart", error);
    return NextResponse.json({ cart: null, error: "Unable to initialize cart" }, { status: 500 });
  }
}




import { cookies } from "next/headers";

const CART_COOKIE_NAME = "ps_cart_id";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function getCartIdFromCookies(): Promise<number | null> {
  const jar = await cookies();
  const value = jar.get(CART_COOKIE_NAME)?.value;
  if (!value) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export async function setCartIdCookie(cartId: number) {
  const jar = await cookies();
  jar.set(CART_COOKIE_NAME, String(cartId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  });
}

export async function clearCartCookie() {
  const jar = await cookies();
  jar.delete(CART_COOKIE_NAME);
}

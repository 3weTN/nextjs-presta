import type { CartSession } from "@/domain/cart/cart-session";
import {
  clearCartCookie,
  getCartIdFromCookies,
  setCartIdCookie,
} from "@/lib/cart-cookie";

export class CookieCartSession implements CartSession {
  async getCartId(): Promise<number | null> {
    return getCartIdFromCookies();
  }

  async setCartId(cartId: number): Promise<void> {
    await setCartIdCookie(cartId);
  }

  async clear(): Promise<void> {
    await clearCartCookie();
  }
}

import type { CartRepository } from "@/domain/cart/cart-repository";
import type { CartSession } from "@/domain/cart/cart-session";
import { CartController } from "@/controllers/cart-controller";
import { PrestashopCartRepository } from "@/models/cart/prestashop-cart-repository";
import { CookieCartSession } from "@/services/cart/cookie-cart-session";

let cartController: CartController | null = null;

export function createCartController(
  repository: CartRepository = new PrestashopCartRepository(),
  session: CartSession = new CookieCartSession()
): CartController {
  return new CartController(repository, session);
}

export function getCartController(): CartController {
  if (!cartController) {
    cartController = createCartController();
  }
  return cartController;
}

export function setCartController(value: CartController | null): void {
  cartController = value;
}

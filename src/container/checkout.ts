import type { CheckoutService } from "@/domain/checkout/checkout-service";
import type { CartRepository } from "@/domain/cart/cart-repository";
import { PrestashopCheckoutService } from "@/models/checkout/prestashop-checkout";
import { PrestashopCartRepository } from "@/models/cart/prestashop-cart-repository";

let checkoutService: CheckoutService | null = null;

export function createCheckoutService(
  repository: CartRepository = new PrestashopCartRepository()
): CheckoutService {
  return new PrestashopCheckoutService(repository);
}

export function getCheckoutService(): CheckoutService {
  if (!checkoutService) {
    checkoutService = createCheckoutService();
  }
  return checkoutService;
}

export function setCheckoutService(value: CheckoutService | null): void {
  checkoutService = value;
}

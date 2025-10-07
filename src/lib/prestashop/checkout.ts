import type { CheckoutPayload } from "@/lib/types";
import { getCheckoutService } from "@/container/checkout";

export function submitCheckout(payload: CheckoutPayload) {
  return getCheckoutService().submitCheckout(payload);
}

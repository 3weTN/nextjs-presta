import type { CheckoutPayload } from "@/lib/types";

export interface CheckoutService {
  submitCheckout(payload: CheckoutPayload): Promise<number>;
}

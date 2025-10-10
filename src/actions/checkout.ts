"use server";

import { revalidatePath } from "next/cache";
import { clearCartCookie } from "@/lib/cart-cookie";
import type { CheckoutPayload } from "@/lib/types";
import { getCheckoutService } from "@/container/checkout";

export interface CheckoutFormInput {
  payload: CheckoutPayload;
}

export interface CheckoutResult {
  success: boolean;
  orderId?: number;
  error?: string;
}

export async function placeOrder({
  payload,
}: CheckoutFormInput): Promise<CheckoutResult> {
  try {
    const orderId = await getCheckoutService().submitCheckout(payload);
    await clearCartCookie();
    revalidatePath("/cart");
    return { success: true, orderId };
  } catch (error) {
    console.error("Checkout failed", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: message };
  }
}

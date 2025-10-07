import CheckoutForm from "@/components/checkout/checkout-form";
import { getPrestashopConfig } from "@/lib/config";
import { getCartIdFromCookies } from "@/lib/cart-cookie";
import { formatCurrency } from "@/lib/format";
import { fetchCart } from "@/lib/prestashop";

function formatMoney(amount: number) {
  return formatCurrency(amount);
}

export default async function CheckoutPage() {
  const cartId = await getCartIdFromCookies();
  const cart = cartId ? await fetchCart(cartId) : null;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-12 text-center">
        <h1 className="text-3xl font-semibold text-zinc-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-zinc-500">Add some products before proceeding to checkout.</p>
      </div>
    );
  }

  const config = getPrestashopConfig();
  const defaults = {
    customerId: config.defaultCustomerId,
    carrierId: config.defaultCarrierId,
    countryId: config.defaultCountryId,
    paymentModule: config.defaultPaymentModule ?? "Bankwire",
  };

  const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <header className="space-y-2">
          <p className="text-sm uppercase tracking-[0.4em] text-zinc-400">Checkout</p>
          <h1 className="text-3xl font-semibold text-zinc-900">Secure payment</h1>
          <p className="text-sm text-zinc-500">Provide your delivery and billing details to finalise the order.</p>
        </header>
        <CheckoutForm cart={cart} defaults={defaults} />
      </div>

      <aside className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900">Order summary</h2>
          <p className="text-sm text-zinc-500">{itemCount} item{itemCount > 1 ? "s" : ""} in your cart.</p>
        </div>
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div key={`${item.productId}-${item.variantId ?? "base"}`} className="flex items-center justify-between text-sm">
              <span className="text-zinc-600">
                {item.name} x {item.quantity}
              </span>
              <span className="font-medium text-zinc-900">{formatMoney(item.totalWithTax)}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm text-zinc-600">
          <div className="flex items-center justify-between">
            <span>Subtotal</span>
            <span>{formatMoney(cart.totalProductsWithTax)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Shipping</span>
            <span>{cart.totalShippingWithTax > 0 ? formatMoney(cart.totalShippingWithTax) : "Calculated at checkout"}</span>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-zinc-100 pt-4 text-base font-semibold text-zinc-900">
          <span>Total</span>
          <span>{formatMoney(cart.totalPaidWithTax || cart.totalProductsWithTax + cart.totalShippingWithTax)}</span>
        </div>
      </aside>
    </div>
  );
}

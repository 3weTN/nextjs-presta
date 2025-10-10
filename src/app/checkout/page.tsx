import Link from "next/link";
import CheckoutForm from "@/components/checkout/checkout-form";
import { getPrestashopConfig } from "@/lib/config";
import { formatCurrency } from "@/lib/format";
import { getCartController } from "@/container/cart";

type CheckoutSearchParams = {
  success?: string;
  orderId?: string;
};

function formatMoney(amount: number) {
  return formatCurrency(amount);
}

interface CheckoutPageProps {
  searchParams?: Promise<CheckoutSearchParams>;
}

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const resolvedSearchParams =
    ((await searchParams) ?? {}) as CheckoutSearchParams;
  const orderPlaced = resolvedSearchParams.success === "1";
  const orderId = resolvedSearchParams.orderId;
  const cart = await getCartController().fetchCurrent();

  if ((!cart || cart.items.length === 0) && orderPlaced) {
    return (
      <div className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-12 text-center shadow-sm">
        <h1 className="text-3xl font-semibold text-zinc-900">Thank you!</h1>
        <p className="text-sm text-zinc-500">
          Your order is received. A confirmation email was sent to your email address
          {orderId ? ` (Order #${orderId})` : ""}.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700"
          >
            Continue shopping
          </Link>
          <Link
            href="/cart"
            className="rounded-full border border-zinc-200 px-6 py-3 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400"
          >
            Review cart
          </Link>
        </div>
      </div>
    );
  }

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
  const successBanner = orderPlaced ? (
    <div className="rounded-3xl border border-green-100 bg-green-50 px-6 py-4 text-sm text-green-800">
      <p className="font-semibold">Order confirmed!</p>
      <p>
        Your order is received. A confirmation email was sent to your email address
        {orderId ? ` (Order #${orderId})` : ""}.
      </p>
    </div>
  ) : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        {successBanner}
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

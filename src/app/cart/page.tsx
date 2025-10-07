import CartView from "@/views/cart/cart-view";
import { getCartController } from "@/container/cart";

export default async function CartPage() {
  const cart = await getCartController().fetchCurrent();

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-zinc-900">Your cart</h1>
        <p className="text-sm text-zinc-500">Review your items, update quantities, and continue to checkout.</p>
      </header>
      <CartView initialCart={cart} />
    </div>
  );
}

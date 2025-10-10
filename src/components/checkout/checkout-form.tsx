"use client";

import { ChangeEvent, FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { placeOrder } from "@/actions/checkout";
import type { Cart, CheckoutAddress } from "@/lib/types";

interface CheckoutFormProps {
  cart: Cart;
  defaults: {
    customerId?: number;
    carrierId?: number;
    countryId?: number;
    paymentModule: string;
  };
}

function createInitialAddress(countryId?: number): CheckoutAddress {
  return {
    firstName: "",
    lastName: "",
    address1: "",
    address2: "",
    postcode: "",
    city: "",
    countryId: countryId ?? 0,
    phone: "",
  };
}

export default function CheckoutForm({ cart, defaults }: CheckoutFormProps) {
  const router = useRouter();
  const [shippingAddress, setShippingAddress] = useState<CheckoutAddress>(createInitialAddress(defaults.countryId));
  const [billingAddress, setBillingAddress] = useState<CheckoutAddress>(createInitialAddress(defaults.countryId));
  const [useShippingForBilling, setUseShippingForBilling] = useState(true);
  const [paymentModule, setPaymentModule] = useState(defaults.paymentModule);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const handleAddressChange = (
    updater: (address: CheckoutAddress, value: string) => CheckoutAddress,
    type: "shipping" | "billing",
  ) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (type === "shipping") {
      setShippingAddress((previous) => updater(previous, value));
    } else {
      setBillingAddress((previous) => updater(previous, value));
    }
  };

  const parseCountryId = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResultMessage(null);

    startTransition(async () => {
      const deliveryAddress = shippingAddress;
      const invoiceAddress = useShippingForBilling ? shippingAddress : billingAddress;

      try {
        const result = await placeOrder({
          payload: {
            cartId: cart.id,
            customerId: defaults.customerId,
            carrierId: defaults.carrierId,
            paymentModule,
            message: message || undefined,
            deliveryAddress,
            invoiceAddress,
          },
        });

        if (result.success) {
          const baseMessage = "Your order is received. A confirmation email was sent to your email address.";
          setResultMessage(
            result.orderId ? `${baseMessage} (Order #${result.orderId})` : baseMessage,
          );
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("cart:updated"));
          }
          const params = new URLSearchParams({ success: "1" });
          if (result.orderId) {
            params.set("orderId", String(result.orderId));
          }
          router.replace(`/checkout?${params.toString()}`);
          router.refresh();
        } else {
          setResultMessage(result.error ?? "Checkout failed. Please try again.");
        }
      } catch (error) {
        console.error("Checkout submission failed", error);
        const detail = error instanceof Error ? error.message : "Unknown error";
        setResultMessage(`Checkout failed: ${detail}`);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="grid gap-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <header className="space-y-1">
          <h2 className="text-xl font-semibold text-zinc-900">Shipping address</h2>
          <p className="text-sm text-zinc-500">Provide the address where you would like to receive your order.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            First name
            <input
              required
              value={shippingAddress.firstName}
              onChange={handleAddressChange((prev, value) => ({ ...prev, firstName: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Last name
            <input
              required
              value={shippingAddress.lastName}
              onChange={handleAddressChange((prev, value) => ({ ...prev, lastName: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700 sm:col-span-2">
            Address line 1
            <input
              required
              value={shippingAddress.address1}
              onChange={handleAddressChange((prev, value) => ({ ...prev, address1: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700 sm:col-span-2">
            Address line 2 (optional)
            <input
              value={shippingAddress.address2 ?? ""}
              onChange={handleAddressChange((prev, value) => ({ ...prev, address2: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Postal code
            <input
              required
              value={shippingAddress.postcode}
              onChange={handleAddressChange((prev, value) => ({ ...prev, postcode: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            City
            <input
              required
              value={shippingAddress.city}
              onChange={handleAddressChange((prev, value) => ({ ...prev, city: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Country ID
            <input
              required
              value={shippingAddress.countryId}
              onChange={handleAddressChange((prev, value) => ({ ...prev, countryId: parseCountryId(value) }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Phone
            <input
              value={shippingAddress.phone ?? ""}
              onChange={handleAddressChange((prev, value) => ({ ...prev, phone: value }), "shipping")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <header className="space-y-1">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">Billing address</h2>
              <p className="text-sm text-zinc-500">Provide invoice details or reuse the shipping address.</p>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-600">
              <input
                type="checkbox"
                checked={useShippingForBilling}
                onChange={(event) => setUseShippingForBilling(event.target.checked)}
              />
              Same as shipping
            </label>
          </div>
        </header>
        <div className={`grid gap-4 sm:grid-cols-2 ${useShippingForBilling ? "pointer-events-none opacity-50" : ""}`}>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            First name
            <input
              required={!useShippingForBilling}
              value={billingAddress.firstName}
              onChange={handleAddressChange((prev, value) => ({ ...prev, firstName: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Last name
            <input
              required={!useShippingForBilling}
              value={billingAddress.lastName}
              onChange={handleAddressChange((prev, value) => ({ ...prev, lastName: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700 sm:col-span-2">
            Address line 1
            <input
              required={!useShippingForBilling}
              value={billingAddress.address1}
              onChange={handleAddressChange((prev, value) => ({ ...prev, address1: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700 sm:col-span-2">
            Address line 2 (optional)
            <input
              value={billingAddress.address2 ?? ""}
              onChange={handleAddressChange((prev, value) => ({ ...prev, address2: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Postal code
            <input
              required={!useShippingForBilling}
              value={billingAddress.postcode}
              onChange={handleAddressChange((prev, value) => ({ ...prev, postcode: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            City
            <input
              required={!useShippingForBilling}
              value={billingAddress.city}
              onChange={handleAddressChange((prev, value) => ({ ...prev, city: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Country ID
            <input
              required={!useShippingForBilling}
              value={billingAddress.countryId}
              onChange={handleAddressChange((prev, value) => ({ ...prev, countryId: parseCountryId(value) }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-700">
            Phone
            <input
              value={billingAddress.phone ?? ""}
              onChange={handleAddressChange((prev, value) => ({ ...prev, phone: value }), "billing")}
              className="rounded-xl border border-zinc-200 px-3 py-2"
            />
          </label>
        </div>
      </section>

      <section className="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <header className="space-y-1">
          <h2 className="text-xl font-semibold text-zinc-900">Payment & delivery</h2>
          <p className="text-sm text-zinc-500">Select a payment module registered with your PrestaShop instance.</p>
        </header>
        <label className="flex flex-col gap-2 text-sm text-zinc-700">
          Payment method
          <input
            required
            value={paymentModule}
            onChange={(event) => setPaymentModule(event.target.value)}
            className="rounded-xl border border-zinc-200 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-zinc-700">
          Order message (optional)
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="min-h-[120px] rounded-xl border border-zinc-200 px-3 py-2"
          />
        </label>
      </section>

      <div className="flex items-center justify-between rounded-3xl border border-zinc-200 bg-white px-6 py-4 shadow-sm">
        <div className="text-sm text-zinc-500">
          {resultMessage ?? "All totals are sourced from your live cart."}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Placing order..." : "Place order"}
        </button>
      </div>
    </form>
  );
}

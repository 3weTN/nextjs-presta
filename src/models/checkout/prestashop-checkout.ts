import type { CartRepository } from "@/domain/cart/cart-repository";
import type { CheckoutService } from "@/domain/checkout/checkout-service";
import { getPrestashopConfig } from "@/lib/config";
import { prestashopRequest } from "@/lib/prestashop/client";
import { CheckoutPayload } from "@/lib/types";

interface AddressResponse {
  address?: {
    id?: string;
  };
}

interface OrderResponse {
  order?: {
    id?: string;
  };
  errors?: {
    error?:
      | Array<
          | string
          | {
              message?: string;
              [key: string]: unknown;
            }
        >
      | {
          message?: string;
          [key: string]: unknown;
        }
      | string;
  };
}

function serializeAddressXml(
  {
    firstName,
    lastName,
    address1,
    address2,
    city,
    postcode,
    phone,
    countryId,
    stateId,
  }: CheckoutPayload["deliveryAddress"],
  customerId: number,
  alias: string
): string {
  const phoneValue = phone ?? "";
  const state = stateId ?? 0;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">\n  <address>\n    <id></id>\n    <id_customer>${customerId}</id_customer>\n    <id_manufacturer>0</id_manufacturer>\n    <id_supplier>0</id_supplier>\n    <id_warehouse>0</id_warehouse>\n    <id_country>${countryId}</id_country>\n    <id_state>${state}</id_state>\n    <alias>${alias}</alias>\n    <company></company>\n    <lastname>${lastName}</lastname>\n    <firstname>${firstName}</firstname>\n    <vat_number></vat_number>\n    <address1>${address1}</address1>\n    <address2>${
    address2 ?? ""
  }</address2>\n    <postcode>${postcode}</postcode>\n    <city>${city}</city>\n    <other></other>\n    <phone>${phoneValue}</phone>\n    <phone_mobile>${phoneValue}</phone_mobile>\n    <dni></dni>\n  </address>\n</prestashop>`;
}

async function createAddress(
  address: CheckoutPayload["deliveryAddress"],
  customerId: number,
  alias: string
): Promise<number> {
  const xml = serializeAddressXml(address, customerId, alias);
  const response = await prestashopRequest<AddressResponse>("/api/addresses", {
    method: "POST",
    rawBody: xml,
  });
  const id = Number.parseInt(response.address?.id ?? "0", 10);
  if (!id) {
    throw new Error(`Failed to create ${alias} address in PrestaShop.`);
  }
  return id;
}

function serializeOrderXml(
  payload: CheckoutPayload,
  orderId: number | null,
  totals: {
    totalProductsWithTax: number;
    totalProductsWithoutTax: number;
    totalShippingWithTax: number;
    totalShippingWithoutTax: number;
    totalPaidWithTax: number;
    totalPaidWithoutTax: number;
  },
  options: {
    cartId: number;
    customerId: number;
    deliveryAddressId: number;
    invoiceAddressId: number;
    currencyId: number;
    languageId: number;
    carrierId: number;
    orderStateId: number;
    deliveryOption?: string;
    secureKey?: string;
    items: Array<{
      productId: number;
      variantId?: number;
      name: string;
      quantity: number;
      unitPriceWithTax: number;
      unitPriceWithoutTax: number;
    }>;
  }
): string {
  const note = payload.message ?? "";
  const deliveryOption = options.deliveryOption ?? "";
  const secureKey = options.secureKey ?? "";
  const orderRowsXml = options.items
    .map((item) => {
      const attributeId = item.variantId ?? 0;
      return `<order_row>\n        <product_id>${
        item.productId
      }</product_id>\n        <product_attribute_id>${attributeId}</product_attribute_id>\n        <product_quantity>${
        item.quantity
      }</product_quantity>\n        <product_name><![CDATA[${
        item.name
      }]]></product_name>\n        <product_price>${item.unitPriceWithoutTax.toFixed(
        6
      )}</product_price>\n        <unit_price_tax_incl>${item.unitPriceWithTax.toFixed(
        6
      )}</unit_price_tax_incl>\n        <unit_price_tax_excl>${item.unitPriceWithoutTax.toFixed(
        6
      )}</unit_price_tax_excl>\n      </order_row>`;
    })
    .join("\n");

  const formattedTotals = {
    totalProductsWithTax: totals.totalProductsWithTax.toFixed(6),
    totalProductsWithoutTax: totals.totalProductsWithoutTax.toFixed(6),
    totalShippingWithTax: totals.totalShippingWithTax.toFixed(6),
    totalShippingWithoutTax: totals.totalShippingWithoutTax.toFixed(6),
    totalPaidWithTax: totals.totalPaidWithTax.toFixed(6),
    totalPaidWithoutTax: totals.totalPaidWithoutTax.toFixed(6),
  };

  return `<?xml version="1.0" encoding="UTF-8"?>\n<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">\n  <order>\n    <id>${
    orderId ?? ""
  }</id>\n    <id_address_delivery>${
    options.deliveryAddressId
  }</id_address_delivery>\n    <id_address_invoice>${
    options.invoiceAddressId
  }</id_address_invoice>\n    <id_cart>${
    options.cartId
  }</id_cart>\n    <id_currency>${
    options.currencyId
  }</id_currency>\n    <id_lang>${
    options.languageId
  }</id_lang>\n    <id_customer>${
    options.customerId
  }</id_customer>\n    <id_carrier>${
    options.carrierId
  }</id_carrier>\n    <current_state>${
    options.orderStateId
  }</current_state>\n    <module>${
    payload.paymentModule
  }</module>\n    <payment>${
    payload.paymentModule
  }</payment>\n    <secure_key><![CDATA[${
    secureKey
  }]]></secure_key>\n    <delivery_option><![CDATA[${
    deliveryOption
  }]]></delivery_option>\n    <conversion_rate>1.000000</conversion_rate>\n    <total_paid>${
    formattedTotals.totalPaidWithoutTax
  }</total_paid>\n    <total_paid_tax_incl>${
    formattedTotals.totalPaidWithTax
  }</total_paid_tax_incl>\n    <total_paid_tax_excl>${
    formattedTotals.totalPaidWithoutTax
  }</total_paid_tax_excl>\n    <total_paid_real>${
    formattedTotals.totalPaidWithTax
  }</total_paid_real>\n    <total_products>${
    formattedTotals.totalProductsWithoutTax
  }</total_products>\n    <total_products_wt>${
    formattedTotals.totalProductsWithTax
  }</total_products_wt>\n    <total_shipping>${
    formattedTotals.totalShippingWithoutTax
  }</total_shipping>\n    <total_shipping_tax_incl>${
    formattedTotals.totalShippingWithTax
  }</total_shipping_tax_incl>\n    <total_shipping_tax_excl>${
    formattedTotals.totalShippingWithoutTax
  }</total_shipping_tax_excl>\n    <carrier_tax_rate>0.000000</carrier_tax_rate>\n    <valid>0</valid>\n    <round_mode>2</round_mode>\n    <round_type>2</round_type>\n    <invoice_number>0</invoice_number>\n    <invoice_date>0000-00-00 00:00:00</invoice_date>\n    <delivery_number>0</delivery_number>\n    <delivery_date>0000-00-00 00:00:00</delivery_date>\n    <note><![CDATA[${note}]]></note>\n    <gift_message></gift_message>\n    <associations>\n      <order_rows>${orderRowsXml}</order_rows>\n    </associations>\n  </order>\n</prestashop>`;
}

export class PrestashopCheckoutService implements CheckoutService {
  constructor(private readonly cartRepository: CartRepository) {}

  async submitCheckout(payload: CheckoutPayload): Promise<number> {
    const config = getPrestashopConfig();
    const orderStateId = config.defaultOrderStateId ?? 1;
    const cart = await this.cartRepository.fetchById(payload.cartId);
    if (!cart) {
      throw new Error("Cannot checkout an unknown cart.");
    }

    const customerId = payload.customerId ?? config.defaultCustomerId;
    if (!customerId) {
      throw new Error(
        "A customer ID is required to place an order. Set PRESTASHOP_DEFAULT_CUSTOMER_ID or provide one in the payload."
      );
    }

    const deliveryAddressId =
      config.defaultAddressDeliveryId !== undefined
        ? config.defaultAddressDeliveryId
        : await createAddress(payload.deliveryAddress, customerId, "Delivery");
    const invoiceAddressId =
      config.defaultAddressInvoiceId !== undefined
        ? config.defaultAddressInvoiceId
        : config.defaultAddressDeliveryId !== undefined
        ? config.defaultAddressDeliveryId
        : await createAddress(payload.invoiceAddress, customerId, "Invoice");

    const carrierId = payload.carrierId ?? config.defaultCarrierId ?? 0;
    const deliveryOption =
      config.defaultAddressDeliveryOption ??
      (deliveryAddressId > 0 && carrierId > 0
        ? `{"${deliveryAddressId}":"${carrierId},"}`
        : "");
    const secureKey = config.defaultSecureKey ?? "";

    const totals = {
      totalProductsWithTax: cart.items.reduce(
        (acc, item) => acc + item.totalWithTax,
        0
      ),
      totalProductsWithoutTax: cart.items.reduce(
        (acc, item) => acc + item.totalWithoutTax,
        0
      ),
      totalShippingWithTax: cart.totalShippingWithTax,
      totalShippingWithoutTax: cart.totalShippingWithoutTax,
    };
    const computedTotals = {
      totalProductsWithTax: totals.totalProductsWithTax,
      totalProductsWithoutTax: totals.totalProductsWithoutTax,
      totalShippingWithTax: totals.totalShippingWithTax,
      totalShippingWithoutTax: totals.totalShippingWithoutTax,
      totalPaidWithTax:
        totals.totalProductsWithTax + totals.totalShippingWithTax,
      totalPaidWithoutTax:
        totals.totalProductsWithoutTax + totals.totalShippingWithoutTax,
    };

    const orderXml = serializeOrderXml(payload, null, computedTotals, {
      cartId: cart.id,
      customerId,
      deliveryAddressId,
      invoiceAddressId,
      currencyId: cart.currencyId,
      languageId: config.defaultLanguageId,
      carrierId,
      orderStateId,
      deliveryOption,
      secureKey,
      items: cart.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        quantity: item.quantity,
        unitPriceWithTax: item.priceWithTax,
        unitPriceWithoutTax: item.priceWithoutTax,
      })),
    });

    console.log("---------Order XML---------", orderXml);

    const response = await prestashopRequest<OrderResponse | string>(
      "/api/orders",
      {
        method: "POST",
        rawBody: orderXml,
      }
    );
    //console.log("---------Response---------", response);
    if (typeof response === "string") {
      console.error("PrestaShop order error response:", response);
    }

    if (typeof response === "string") {
      const trimmed = response.trim();
      throw new Error(
        trimmed
          ? `Failed to create order in PrestaShop: ${trimmed}`
          : "Failed to create order in PrestaShop."
      );
    }

    const orderId = Number.parseInt(response.order?.id ?? "0", 10);
    if (!orderId) {
      const errorMessage = extractOrderError(response);
      throw new Error(errorMessage ?? "Failed to create order in PrestaShop.");
    }

    return orderId;
  }
}

function extractOrderError(response: OrderResponse): string | null {
  const rawErrors = response.errors?.error;
  if (!rawErrors) {
    return null;
  }

  const errorsArray = Array.isArray(rawErrors) ? rawErrors : [rawErrors];
  const messages = errorsArray
    .map((entry) => {
      if (!entry) {
        return null;
      }
      if (typeof entry === "string") {
        return entry;
      }
      if (typeof entry.message === "string") {
        return entry.message;
      }
      if ("@message" in entry && typeof entry["@message"] === "string") {
        return entry["@message"];
      }
      return JSON.stringify(entry);
    })
    .filter((message): message is string => Boolean(message?.length));

  if (messages.length > 0) {
    return `Failed to create order in PrestaShop: ${messages.join("; ")}`;
  }

  return null;
}

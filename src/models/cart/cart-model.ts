import { getPrestashopConfig } from "@/lib/config";
import { prestashopRequest } from "@/lib/prestashop/client";
import { fetchProductById } from "@/lib/prestashop/products";
import { ensureArray, toNumber } from "@/lib/prestashop/utils";
import { Cart, CartItem } from "@/lib/types";

interface RawCartRow {
  id?: string;
  id_product: string;
  id_product_attribute?: string;
  id_address_delivery?: string;
  quantity: string;
}

interface RawCart {
  id?: string;
  id_address_delivery?: string;
  id_address_invoice?: string;
  id_currency?: string;
  id_customer?: string;
  id_guest?: string;
  id_lang?: string;
  id_carrier?: string;
  id_shop?: string;
  id_shop_group?: string;
  recyclable?: string;
  gift?: string;
  gift_message?: string | null;
  message?: string | null;
  total_products?: string;
  total_products_wt?: string;
  total_shipping?: string;
  total_shipping_tax_incl?: string;
  total_shipping_tax_excl?: string;
  total_paid?: string;
  total_paid_tax_incl?: string;
  total_paid_tax_excl?: string;
  associations?: {
    cart_rows?:
      | Array<RawCartRow>
      | {
          cart_row?: Array<RawCartRow> | RawCartRow;
        };
  };
  delivery_option?: string;
  secure_key?: string;
}

interface CartResponse {
  cart?: RawCart;
}

export interface CreateCartRowInput {
  productId: number;
  variantId?: number;
  quantity: number;
  addressDeliveryId?: number;
}

function normalizeRows(raw: RawCart): RawCartRow[] {
  const cartRows = raw.associations?.cart_rows;
  if (!cartRows) {
    return [];
  }
  // Support both shapes: { cart_rows: [...] } and { cart_rows: { cart_row: [...] } }
  if (Array.isArray(cartRows)) {
    return ensureArray(cartRows);
  }
  return ensureArray(cartRows.cart_row ?? []);
}

function serializeCartXml(cart: RawCart, rows: RawCartRow[]): string {
  const {
    defaultCurrencyId,
    defaultLanguageId,
    defaultShopId,
    defaultShopGroupId,
    defaultCustomerId,
    defaultGuestId,
    defaultCarrierId,
  } = getPrestashopConfig();

  const ensureValue = (
    value: string | undefined,
    fallback: number | string = "0"
  ) => {
    if (value === undefined || value === null || value === "") {
      return String(fallback);
    }
    return String(value);
  };

  const rowsXml = rows
    .map((row) => {
      const attributeId = row.id_product_attribute
        ? Number.parseInt(row.id_product_attribute, 10)
        : 0;
      const addressDeliveryId = row.id_address_delivery
        ? Number.parseInt(row.id_address_delivery, 10)
        : 0;
      return `<cart_row>
        <id_product>${Number.parseInt(row.id_product, 10)}</id_product>
        <id_product_attribute>${attributeId}</id_product_attribute>
        <id_address_delivery>${addressDeliveryId}</id_address_delivery>
        <quantity>${Number.parseInt(row.quantity, 10)}</quantity>
      </cart_row>`;
    })
    .join("\n");

  const idSegment = cart.id ? `    <id>${ensureValue(cart.id, "")}</id>\n` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <cart>
${idSegment}    <id_address_delivery>${ensureValue(
    cart.id_address_delivery,
    0
  )}</id_address_delivery>
    <id_address_invoice>${ensureValue(
      cart.id_address_invoice,
      0
    )}</id_address_invoice>
    <id_currency>${ensureValue(
      cart.id_currency,
      defaultCurrencyId
    )}</id_currency>
    <id_customer>${ensureValue(
      cart.id_customer,
      defaultCustomerId ?? 0
    )}</id_customer>
    <id_guest>${ensureValue(cart.id_guest, defaultGuestId ?? 0)}</id_guest>
    <id_lang>${ensureValue(cart.id_lang, defaultLanguageId)}</id_lang>
    <id_shop_group>${ensureValue(
      cart.id_shop_group,
      defaultShopGroupId ?? 1
    )}</id_shop_group>
    <id_shop>${ensureValue(cart.id_shop, defaultShopId ?? 1)}</id_shop>
    <id_carrier>${ensureValue(
      cart.id_carrier,
      defaultCarrierId ?? 0
    )}</id_carrier>
    <recyclable>${ensureValue(cart.recyclable, 0)}</recyclable>
    <gift>${ensureValue(cart.gift, 0)}</gift>
    <gift_message>${cart.gift_message ?? ""}</gift_message>
    <message>${cart.message ?? ""}</message>
    <delivery_option><![CDATA[${cart.delivery_option ?? ""}]]></delivery_option>
    <secure_key><![CDATA[${cart.secure_key ?? ""}]]></secure_key>
${
  rows.length
    ? `    <associations>\n      <cart_rows>${rowsXml}</cart_rows>\n    </associations>`
    : ""
}
  </cart>
</prestashop>`;
}

function toRawCartRows(
  rows: CreateCartRowInput[],
  defaultAddress: number
): RawCartRow[] {
  return rows.map((row) => ({
    id_product: String(row.productId),
    id_product_attribute: String(row.variantId ?? 0),
    id_address_delivery: String(row.addressDeliveryId ?? defaultAddress),
    quantity: String(row.quantity),
  }));
}

function mapTotals(raw: RawCart) {
  return {
    totalProductsWithoutTax: toNumber(
      raw.total_products ?? raw.total_products_wt,
      0
    ),
    totalProductsWithTax: toNumber(
      raw.total_products_wt ?? raw.total_products,
      0
    ),
    totalShippingWithoutTax: toNumber(
      raw.total_shipping_tax_excl ?? raw.total_shipping,
      0
    ),
    totalShippingWithTax: toNumber(
      raw.total_shipping_tax_incl ?? raw.total_shipping,
      0
    ),
    totalPaidWithoutTax: toNumber(
      raw.total_paid_tax_excl ?? raw.total_paid ?? raw.total_products,
      0
    ),
    totalPaidWithTax: toNumber(
      raw.total_paid_tax_incl ?? raw.total_paid ?? raw.total_products_wt,
      0
    ),
  };
}

export async function fetchCart(cartId: number): Promise<Cart | null> {
  const maxAttempts = 6;
  const baseDelayMs = 250;
  let raw: RawCart | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const payload = await prestashopRequest<CartResponse>(
      `/api/carts/${cartId}`,
      {
        searchParams: {
          display: "full",
        },
      }
    ).catch((error: unknown) => {
      if (
        error instanceof Error &&
        "status" in error &&
        (error as { status: number }).status === 404
      ) {
        return { cart: undefined } satisfies CartResponse;
      }
      throw error;
    });

    raw = payload.cart;
    if (!raw) {
      try {
        const listPayload = await prestashopRequest<Record<string, unknown>>(
          "/api/carts",
          {
            searchParams: {
              display: "full",
              "filter[id]": `[${cartId}]`,
              limit: 1,
            } as unknown as Record<string, string>,
          }
        );
        const cartsValue = (listPayload as { carts?: unknown }).carts;
        if (Array.isArray(cartsValue) && cartsValue.length > 0) {
          raw = cartsValue[0] as RawCart;
        } else {
          const cartsContainer = cartsValue as { cart?: unknown } | undefined;
          const cartList = cartsContainer?.cart;
          if (Array.isArray(cartList) && cartList.length > 0) {
            raw = cartList[0] as RawCart;
          } else if (cartList && typeof cartList === "object") {
            raw = cartList as RawCart;
          }
        }
      } catch {
        // ignore and continue
      }
    }

    if (raw && raw.id) {
      break;
    }

    if (attempt < maxAttempts) {
      await sleep(baseDelayMs * Math.pow(2, attempt - 1));
      continue;
    }
  }

  if (!raw || !raw.id) {
    return null;
  }

  let rows = normalizeRows(raw);
  // If fallback list endpoint returned a cart without associations, refetch by ID
  if (!rows.length) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const byId: CartResponse = await prestashopRequest<CartResponse>(
        `/api/carts/${raw.id}`,
        { searchParams: { display: "full" } }
      ).catch(() => ({ cart: undefined } as CartResponse));
      if (byId.cart && byId.cart.associations) {
        const refreshed: RawCart = byId.cart;
        raw = refreshed;
        rows = normalizeRows(refreshed);
        if (rows.length) break;
      }
      await sleep(150 * Math.pow(2, attempt - 1));
    }
  }
  const items: CartItem[] = await Promise.all(
    rows.map(async (row, index) => {
      const productId = Number.parseInt(row.id_product, 10);
      const variantId = row.id_product_attribute
        ? Number.parseInt(row.id_product_attribute, 10)
        : undefined;
      const quantity = Number.parseInt(row.quantity, 10);
      const product = await fetchProductById(productId);

      if (!product) {
        return {
          id: index,
          productId,
          variantId,
          name: `Product #${productId}`,
          quantity,
          priceWithTax: 0,
          priceWithoutTax: 0,
          totalWithTax: 0,
          totalWithoutTax: 0,
          image: null,
        } satisfies CartItem;
      }

      const variant = product.variants.find((item) => item.id === variantId);
      const unitPriceWithTax = variant?.priceWithTax ?? product.priceWithTax;
      const unitPriceWithoutTax =
        variant?.priceWithoutTax ?? product.priceWithoutTax;

      return {
        id:
          Number.parseInt(
            row.id ?? `${product.id}${variantId ?? 0}${index}`,
            10
          ) || index,
        productId: product.id,
        variantId,
        name: product.name,
        quantity,
        priceWithTax: unitPriceWithTax,
        priceWithoutTax: unitPriceWithoutTax,
        totalWithTax: unitPriceWithTax * quantity,
        totalWithoutTax: unitPriceWithoutTax * quantity,
        image: product.coverImage ?? product.images[0]?.url ?? null,
      } satisfies CartItem;
    })
  );

  const totals = mapTotals(raw);
  // If PrestaShop payload doesn't include totals yet, derive from items
  const itemsSubtotalWithTax = items.reduce(
    (sum, item) => sum + item.totalWithTax,
    0
  );
  const itemsSubtotalWithoutTax = items.reduce(
    (sum, item) => sum + item.totalWithoutTax,
    0
  );
  if (!totals.totalProductsWithTax && items.length) {
    totals.totalProductsWithTax = itemsSubtotalWithTax;
  }
  if (!totals.totalProductsWithoutTax && items.length) {
    totals.totalProductsWithoutTax = itemsSubtotalWithoutTax;
  }
  const currencyId = raw.id_currency
    ? Number.parseInt(raw.id_currency, 10)
    : getPrestashopConfig().defaultCurrencyId;

  return {
    id: Number.parseInt(raw.id ?? "0", 10),
    items,
    currencyId,
    totalProductsWithTax: totals.totalProductsWithTax,
    totalProductsWithoutTax: totals.totalProductsWithoutTax,
    totalShippingWithTax: totals.totalShippingWithTax,
    totalShippingWithoutTax: totals.totalShippingWithoutTax,
    totalPaidWithTax: totals.totalPaidWithTax,
    totalPaidWithoutTax: totals.totalPaidWithoutTax,
  } satisfies Cart;
}

export interface CreateCartInput {
  customerId?: number;
  guestId?: number;
  currencyId?: number;
  languageId?: number;
  carrierId?: number;
  deliveryAddressId?: number;
  invoiceAddressId?: number;
}

interface CustomerResponse {
  prestashop?: { customer?: { secure_key?: string } };
  customer?: { secure_key?: string };
}

export async function createCart(
  input: CreateCartInput = {},
  initialRows: CreateCartRowInput[] = []
): Promise<number> {
  const config = getPrestashopConfig();

  const customerId = input.customerId ?? config.defaultCustomerId;
  const guestId = input.guestId ?? config.defaultGuestId;
  const deliveryAddressId =
    input.deliveryAddressId ??
    config.defaultAddressDeliveryId ??
    0;
  const invoiceAddressId =
    input.invoiceAddressId ??
    config.defaultAddressInvoiceId ??
    deliveryAddressId ??
    0;
  const carrierId = input.carrierId ?? config.defaultCarrierId ?? 0;
  const currencyId = input.currencyId ?? config.defaultCurrencyId;
  const languageId = input.languageId ?? config.defaultLanguageId;

  // Fetch customer's secure_key (required for valid order creation)
  let secureKey = "";
  if (customerId) {
    try {
      const customerResponse = await prestashopRequest<CustomerResponse>(
        `/api/customers/${customerId}`,
        { searchParams: { display: "full" } }
      );
      secureKey =
        customerResponse?.customer?.secure_key ??
        customerResponse?.prestashop?.customer?.secure_key ??
        "";
    } catch (error) {
      console.warn("Could not fetch customer secure_key:", error);
    }
  }
  if (!secureKey && config.defaultSecureKey) {
    secureKey = config.defaultSecureKey;
  }

  // Prepare delivery_option JSON (required for cart→order conversion)
  const deliveryOption =
    config.defaultAddressDeliveryOption ??
    (deliveryAddressId > 0 && carrierId > 0
      ? `{"${deliveryAddressId}":"${carrierId},"}`
      : "");

  // Build cart rows
  const rawRows = toRawCartRows(initialRows, deliveryAddressId);

  // Build the raw cart payload
  const payloadCart: RawCart = {
    id_address_delivery: String(deliveryAddressId),
    id_address_invoice: String(invoiceAddressId),
    id_currency: String(currencyId),
    id_customer: customerId ? String(customerId) : undefined,
    id_guest: guestId ? String(guestId) : undefined,
    id_lang: String(languageId),
    id_shop_group: String(config.defaultShopGroupId ?? 1),
    id_shop: String(config.defaultShopId ?? 1),
    id_carrier: String(carrierId),
    recyclable: "0",
    gift: "0",
    gift_message: "",
    message: "",
    delivery_option: deliveryOption,
    secure_key: secureKey,
    associations: rawRows.length
      ? { cart_rows: { cart_row: rawRows.length === 1 ? rawRows[0] : rawRows } }
      : undefined,
  };

  // Serialize to XML for PrestaShop Webservice
  const xml = serializeCartXml(payloadCart, rawRows);

  try {
    const response = await prestashopRequest<CartResponse>("/api/carts", {
      method: "POST",
      rawBody: xml,
    });

    const cartId = Number.parseInt(response.cart?.id ?? "0", 10);
    if (!cartId) {
      throw new Error("Failed to create cart in PrestaShop: empty ID.");
    }

    console.log(`Cart created successfully: ID ${cartId}`);
    return cartId;
  } catch (error) {
    console.error("Failed to create cart in PrestaShop", error);
    if (error instanceof Error && "payload" in error) {
      console.error(
        "Response payload:",
        JSON.stringify((error as { payload?: unknown }).payload, null, 2)
      );
    }
    throw error;
  }
}

export interface ModifyCartItemInput {
  cartId: number;
  productId: number;
  variantId?: number;
  quantity: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchCartRaw(cartId: number): Promise<RawCart> {
  const maxAttempts = 6;
  const baseDelayMs = 250;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const payload = await prestashopRequest<CartResponse>(
      `/api/carts/${cartId}`,
      {
        searchParams: { display: "full" },
      }
    ).catch((error: unknown) => {
      if (
        error instanceof Error &&
        "status" in error &&
        (error as { status: number }).status === 404
      ) {
        return { cart: undefined } satisfies CartResponse;
      }
      throw error;
    });

    if (payload.cart) {
      return payload.cart;
    }

    // Fallback: try list endpoint with filter[id]
    try {
      const listPayload = await prestashopRequest<Record<string, unknown>>(
        "/api/carts",
        {
          searchParams: {
            display: "full",
            "filter[id]": `[${cartId}]`,
            limit: 1,
          } as unknown as Record<string, string>,
        }
      );
      const cartsValue = (listPayload as { carts?: unknown }).carts;
      // Some servers return { carts: { cart: [...] } }, others return { carts: [...] }
      if (Array.isArray(cartsValue) && cartsValue.length > 0) {
        return cartsValue[0] as RawCart;
      }
      const cartsContainer = cartsValue as { cart?: unknown } | undefined;
      const cartList = cartsContainer?.cart;
      if (Array.isArray(cartList) && cartList.length > 0) {
        return cartList[0] as RawCart;
      }
      if (cartList && typeof cartList === "object") {
        return cartList as RawCart;
      }
    } catch {
      // ignore and continue retry loop
    }

    if (attempt < maxAttempts) {
      await sleep(baseDelayMs * Math.pow(2, attempt - 1));
      continue;
    }
  }

  throw Object.assign(new Error(`Cart ${cartId} not found.`), { status: 404 });
}

function upsertCartRow(
  rows: RawCartRow[],
  input: ModifyCartItemInput
): RawCartRow[] {
  const targetIndex = rows.findIndex((row) => {
    const rowProductId = Number.parseInt(row.id_product, 10);
    const rowAttributeId = row.id_product_attribute
      ? Number.parseInt(row.id_product_attribute, 10)
      : undefined;
    return (
      rowProductId === input.productId && rowAttributeId === input.variantId
    );
  });

  if (targetIndex === -1) {
    if (input.quantity <= 0) {
      return rows;
    }
    return [
      ...rows,
      {
        id_product: String(input.productId),
        id_product_attribute: input.variantId ? String(input.variantId) : "0",
        id_address_delivery: rows[0]?.id_address_delivery ?? "0",
        quantity: String(input.quantity),
      },
    ];
  }

  if (input.quantity <= 0) {
    return rows.filter((_, index) => index !== targetIndex);
  }

  const updated = [...rows];
  updated[targetIndex] = {
    ...rows[targetIndex],
    quantity: String(input.quantity),
  };
  return updated;
}

export async function setCartItemQuantity(
  input: ModifyCartItemInput
): Promise<Cart> {
  const rawCart = await fetchCartRaw(input.cartId);
  const rows = normalizeRows(rawCart);
  let updatedRows = upsertCartRow(rows, input);
  // Merge duplicate rows for same product/attribute/address into one row
  const merged: Record<string, RawCartRow> = {};
  for (const row of updatedRows) {
    const key = `${Number.parseInt(row.id_product, 10)}|${
      row.id_product_attribute
        ? Number.parseInt(row.id_product_attribute, 10)
        : 0
    }|${row.id_address_delivery ?? "0"}`;
    const existing = merged[key];
    if (existing) {
      const qty =
        Number.parseInt(existing.quantity, 10) +
        Number.parseInt(row.quantity, 10);
      merged[key] = { ...existing, quantity: String(qty) };
    } else {
      merged[key] = row;
    }
  }
  updatedRows = Object.values(merged);
  const xml = serializeCartXml(rawCart, updatedRows);
  await prestashopRequest(`/api/carts/${input.cartId}`, {
    method: "PUT",
    rawBody: xml,
  });

  // Retry fetch after update to tolerate eventual consistency
  const maxAttempts = 5;
  const baseDelayMs = 150;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const cart = await fetchCart(input.cartId);
    if (cart) {
      return cart;
    }
    if (attempt < maxAttempts) {
      await sleep(baseDelayMs * Math.pow(2, attempt - 1));
      continue;
    }
  }
  throw new Error("Cart not found after update.");
}

export async function removeCartItem(
  cartId: number,
  productId: number,
  variantId?: number
): Promise<Cart> {
  return setCartItemQuantity({ cartId, productId, variantId, quantity: 0 });
}

export async function addCartItem(input: ModifyCartItemInput): Promise<Cart> {
  if (input.quantity <= 0) {
    throw new Error("Quantity must be greater than zero when adding to cart.");
  }

  const rawCart = await fetchCartRaw(input.cartId);
  const rows = normalizeRows(rawCart);
  const existingRow = rows.find((row) => {
    const rowProductId = Number.parseInt(row.id_product, 10);
    const rowAttributeId = row.id_product_attribute
      ? Number.parseInt(row.id_product_attribute, 10)
      : undefined;
    return (
      rowProductId === input.productId && rowAttributeId === input.variantId
    );
  });

  const newQuantity =
    (existingRow ? Number.parseInt(existingRow.quantity, 10) : 0) +
    input.quantity;

  return setCartItemQuantity({ ...input, quantity: newQuantity });
}

export async function ensureCart(cartId?: number | null): Promise<number> {
  if (cartId) {
    const cart = await fetchCart(cartId);
    if (cart) {
      return cartId;
    }
  }
  return createCart();
}

import { Product, ProductImage, ProductVariant } from "@/lib/types";
import { getPrestashopConfig } from "@/lib/config";
import {
  buildImageUrl,
  ensureArray,
  pickLocalizedValue,
  toNumber,
} from "@/lib/prestashop/utils";
import { prestashopRequest } from "@/lib/prestashop/client";

type LocalizedField = string | Array<{ id: string; value: string }> | null | undefined;

type MaybeWrappedId =
  | string
  | number
  | { [key: string]: MaybeWrappedId };

interface RawProduct {
  id: string;
  id_default_image?: MaybeWrappedId;
  active?: string;
  price?: string;
  price_tax_incl?: string;
  price_tax_excl?: string;
  link_rewrite?: LocalizedField;
  name?: LocalizedField;
  description?: LocalizedField;
  description_short?: LocalizedField;
  associations?: {
    categories?: {
      category?: Array<{ id: MaybeWrappedId }> | { id: MaybeWrappedId };
    };
    images?: {
      image?: Array<{ id: MaybeWrappedId }> | { id: MaybeWrappedId };
    };
    stock_availables?: {
      stock_available?: Array<{ id: MaybeWrappedId; quantity: string }> | { id: MaybeWrappedId; quantity: string };
    };
    combinations?: {
      combination?: Array<RawCombination> | RawCombination;
    };
  };
}

interface RawCombination {
  id: string;
  reference?: string;
  price?: string;
  price_tax_incl?: string;
  price_tax_excl?: string;
  quantity?: string;
  attributes?: {
    attribute?: Array<{ id: string; name: LocalizedField }> | { id: string; name: LocalizedField };
  };
}

interface ProductsResponse {
  products?: RawProduct[] | { product: RawProduct | RawProduct[] };
  product?: RawProduct;
}

type NestedProductsResponse = ProductsResponse & { prestashop?: ProductsResponse };

const ID_CANDIDATE_KEYS = [
  "@value",
  "_value",
  "value",
  "#text",
  "$",
  "_",
  "__cdata",
  "$value",
];

function unwrapId(value: MaybeWrappedId | undefined): string | number | null {
  if (value == null) {
    return null;
  }

  if (typeof value === "string" || typeof value === "number") {
    return value;
  }

  for (const key of ID_CANDIDATE_KEYS) {
    if (key in value) {
      return unwrapId(value[key] as MaybeWrappedId);
    }
  }

  if ("id" in value) {
    return unwrapId(value.id as MaybeWrappedId);
  }

  return null;
}

function parseId(value: MaybeWrappedId | undefined): number | null {
  const unwrapped = unwrapId(value);
  if (typeof unwrapped === "number") {
    return Number.isNaN(unwrapped) ? null : unwrapped;
  }
  if (typeof unwrapped === "string") {
    const parsed = Number.parseInt(unwrapped, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function unwrapProductsPayload(payload: unknown): ProductsResponse | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  if ("product" in payload || "products" in payload) {
    return payload as ProductsResponse;
  }

  if ("prestashop" in payload && typeof (payload as { prestashop?: unknown }).prestashop === "object") {
    return unwrapProductsPayload((payload as { prestashop?: unknown }).prestashop);
  }

  return null;
}

function extractSingleProduct(payload: unknown): RawProduct | null {
  const unwrapped = unwrapProductsPayload(payload);
  if (!unwrapped) {
    return null;
  }

  if (unwrapped.product) {
    return unwrapped.product;
  }

  const productsField = unwrapped.products;
  if (!productsField) {
    return null;
  }

  if (Array.isArray(productsField)) {
    return productsField[0] ?? null;
  }

  if (typeof productsField === "object" && productsField !== null) {
    const { product } = productsField as { product?: RawProduct | RawProduct[] };
    if (Array.isArray(product)) {
      return product[0] ?? null;
    }
    if (product) {
      return product;
    }
  }

  return null;
}

function extractProductList(payload: unknown): RawProduct[] {
  const unwrapped = unwrapProductsPayload(payload);
  if (!unwrapped) {
    return [];
  }

  if (Array.isArray(unwrapped.products)) {
    return unwrapped.products;
  }

  if (unwrapped.products && typeof unwrapped.products === "object") {
    const { product } = unwrapped.products as { product?: RawProduct | RawProduct[] };
    if (Array.isArray(product)) {
      return product;
    }
    if (product) {
      return [product];
    }
  }

  if (unwrapped.product) {
    return [unwrapped.product];
  }

  return [];
}

function mapImages(productId: number, raw: RawProduct): ProductImage[] {
  const images = ensureArray(raw.associations?.images?.image ?? []);
  return images
    .map((image, index) => {
      const imageId = parseId((image as { id?: MaybeWrappedId }).id);
      if (imageId == null) {
        return null;
      }
      return {
        id: imageId,
        url: buildImageUrl("products", productId, imageId) ?? "",
        position: index,
      } satisfies ProductImage;
    })
    .filter((image): image is ProductImage => Boolean(image?.url));
}

function mapVariants(productId: number, raw: RawProduct): ProductVariant[] {
  const combinations = ensureArray(raw.associations?.combinations?.combination ?? []);
  return combinations.map((combination) => {
    const name = ensureArray(combination.attributes?.attribute ?? [])
      .map((attribute) => pickLocalizedValue(attribute.name))
      .filter(Boolean)
      .join(" / ");

    return {
      id: Number.parseInt(combination.id, 10),
      name: name || `Variant ${combination.id}`,
      reference: combination.reference ?? undefined,
      priceWithTax: toNumber(
        combination.price_tax_incl ?? combination.price,
        toNumber(raw.price_tax_incl ?? raw.price),
      ),
      priceWithoutTax: toNumber(
        combination.price_tax_excl ?? combination.price,
        toNumber(raw.price_tax_excl ?? raw.price),
      ),
      stockQuantity: toNumber(combination.quantity, 0),
    } satisfies ProductVariant;
  });
}

function mapCategories(raw: RawProduct): number[] {
  const categories = ensureArray(raw.associations?.categories?.category ?? []);
  return categories
    .map((category) => parseId((category as { id?: MaybeWrappedId }).id))
    .filter((id): id is number => typeof id === "number" && !Number.isNaN(id));
}

export function mapProduct(raw: RawProduct): Product {
  const productId = parseId(raw.id) ?? 0;
  const { defaultCurrencyId } = getPrestashopConfig();

  const priceWithTax = toNumber(raw.price_tax_incl ?? raw.price);
  const priceWithoutTax = toNumber(raw.price_tax_excl ?? raw.price);
  const stock = ensureArray(raw.associations?.stock_availables?.stock_available ?? [])
    .map((stockItem) => toNumber(stockItem.quantity, 0))
    .reduce((acc, quantity) => acc + quantity, 0);

  const coverImageId = parseId(raw.id_default_image);
  const coverImage = buildImageUrl("products", productId, coverImageId ?? undefined);

  return {
    id: productId,
    name: pickLocalizedValue(raw.name),
    description: pickLocalizedValue(raw.description) || undefined,
    shortDescription: pickLocalizedValue(raw.description_short) || undefined,
    slug: pickLocalizedValue(raw.link_rewrite),
    priceWithTax,
    priceWithoutTax,
    currencyId: defaultCurrencyId,
    stockQuantity: stock,
    coverImage,
    images: mapImages(productId, raw),
    categories: mapCategories(raw),
    variants: mapVariants(productId, raw),
  } satisfies Product;
}

export interface FetchProductsOptions {
  page?: number;
  pageSize?: number;
  categoryId?: number;
  search?: string;
}

function buildFilters({ categoryId, search }: FetchProductsOptions): Record<string, string | number> {
  const filters: Record<string, string | number> = {
    "filter[active]": 1,
  };

  if (categoryId) {
    filters["filter[id_category_default]"] = categoryId;
  }

  if (search) {
    filters["filter[name]"] = `%${search}%`;
  }

  return filters;
}

export async function fetchProducts(options: FetchProductsOptions = {}): Promise<Product[]> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.max(1, options.pageSize ?? 20);
  const start = (page - 1) * pageSize;

  const payload = await prestashopRequest<NestedProductsResponse>("/api/products", {
    searchParams: {
      display: "full",
      limit: `${start},${pageSize}`,
      sort: "id_ASC",
      ...buildFilters(options),
    },
  });

  const raws = extractProductList(payload);
  return raws.map(mapProduct);
}

export async function fetchProductById(id: number): Promise<Product | null> {
  const payload = await prestashopRequest<NestedProductsResponse>(`/api/products/${id}`, {
    searchParams: {
      display: "full",
    },
  });
  const raw = extractSingleProduct(payload);
  if (!raw) {
    console.error("PrestaShop product payload missing product data", payload);
    return null;
  }
  return mapProduct(raw);
}

import type { FetchProductsOptions } from "@/models/products/product-model";
import { getProductController } from "@/container/product";

export type { FetchProductsOptions } from "@/models/products/product-model";

export function fetchProducts(options?: FetchProductsOptions) {
  return getProductController().list(options);
}

export function fetchProductById(id: number) {
  return getProductController().getById(id);
}

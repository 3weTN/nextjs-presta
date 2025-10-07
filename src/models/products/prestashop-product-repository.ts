import type { ProductRepository } from "@/domain/products/product-repository";
import type { FetchProductsOptions } from "./product-model";
import {
  fetchProductById,
  fetchProducts,
} from "./product-model";

export class PrestashopProductRepository implements ProductRepository {
  fetchProducts(options?: FetchProductsOptions) {
    return fetchProducts(options);
  }

  fetchProductById(id: number) {
    return fetchProductById(id);
  }
}

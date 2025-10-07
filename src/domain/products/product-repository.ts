import type { Product } from "@/lib/types";
import type { FetchProductsOptions } from "@/models/products/product-model";

export interface ProductRepository {
  fetchProducts(options?: FetchProductsOptions): Promise<Product[]>;
  fetchProductById(id: number): Promise<Product | null>;
}

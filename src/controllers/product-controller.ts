import type { ProductRepository } from "@/domain/products/product-repository";
import type { Product } from "@/lib/types";
import type { FetchProductsOptions } from "@/models/products/product-model";

export class ProductController {
  constructor(private readonly repository: ProductRepository) {}

  list(options?: FetchProductsOptions): Promise<Product[]> {
    return this.repository.fetchProducts(options);
  }

  getById(id: number): Promise<Product | null> {
    return this.repository.fetchProductById(id);
  }
}

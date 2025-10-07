import { ProductController } from "@/controllers/product-controller";
import type { ProductRepository } from "@/domain/products/product-repository";
import { PrestashopProductRepository } from "@/models/products/prestashop-product-repository";

let productController: ProductController | null = null;

export function createProductController(
  repository: ProductRepository = new PrestashopProductRepository()
): ProductController {
  return new ProductController(repository);
}

export function getProductController(): ProductController {
  if (!productController) {
    productController = createProductController();
  }
  return productController;
}

export function setProductController(value: ProductController | null): void {
  productController = value;
}

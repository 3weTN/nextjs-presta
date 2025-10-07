import { CategoryController } from "@/controllers/category-controller";
import type { CategoryRepository } from "@/domain/categories/category-repository";
import { PrestashopCategoryRepository } from "@/models/categories/prestashop-category-repository";

let categoryController: CategoryController | null = null;

export function createCategoryController(
  repository: CategoryRepository = new PrestashopCategoryRepository()
): CategoryController {
  return new CategoryController(repository);
}

export function getCategoryController(): CategoryController {
  if (!categoryController) {
    categoryController = createCategoryController();
  }
  return categoryController;
}

export function setCategoryController(value: CategoryController | null): void {
  categoryController = value;
}

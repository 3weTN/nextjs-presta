import type { CategoryRepository } from "@/domain/categories/category-repository";
import type { Category } from "@/lib/types";

export class CategoryController {
  constructor(private readonly repository: CategoryRepository) {}

  list(): Promise<Category[]> {
    return this.repository.fetchCategories();
  }

  getById(id: number): Promise<Category | null> {
    return this.repository.fetchCategoryById(id);
  }
}

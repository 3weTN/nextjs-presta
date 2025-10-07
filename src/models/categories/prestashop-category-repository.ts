import type { CategoryRepository } from "@/domain/categories/category-repository";
import { fetchCategories, fetchCategoryById } from "./category-model";

export class PrestashopCategoryRepository implements CategoryRepository {
  fetchCategories() {
    return fetchCategories();
  }

  fetchCategoryById(id: number) {
    return fetchCategoryById(id);
  }
}

import type { Category } from "@/lib/types";

export interface CategoryRepository {
  fetchCategories(): Promise<Category[]>;
  fetchCategoryById(id: number): Promise<Category | null>;
}

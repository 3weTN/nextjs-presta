import { getCategoryController } from "@/container/category";

export function fetchCategories() {
  return getCategoryController().list();
}

export function fetchCategoryById(id: number) {
  return getCategoryController().getById(id);
}

import { Category } from "@/lib/types";
import {
  ensureArray,
  buildImageUrl,
  pickLocalizedValue,
} from "@/lib/prestashop/utils";
import { prestashopRequest } from "@/lib/prestashop/client";

interface RawCategory {
  id: string;
  id_parent?: string;
  active?: string;
  name?: LocalizedField;
  description?: LocalizedField;
  link_rewrite?: LocalizedField;
  associations?: {
    images?: {
      image?: Array<{ id: string }> | { id: string };
    };
  };
}

type LocalizedField = string | Array<{ id: string; value: string }>; // matches in utils

interface CategoriesResponse {
  categories?: RawCategory[];
  category?: RawCategory;
}

function mapCategory(raw: RawCategory): Category {
  const imageId = (() => {
    const images = raw.associations?.images?.image;
    if (!images) {
      return null;
    }
    if (Array.isArray(images)) {
      return images[0]?.id ? Number.parseInt(images[0].id, 10) : null;
    }
    if ("id" in images) {
      return Number.parseInt(images.id, 10);
    }
    return null;
  })();

  const categoryId = Number.parseInt(raw.id, 10);

  return {
    id: categoryId,
    name: pickLocalizedValue(raw.name),
    description: pickLocalizedValue(raw.description) || undefined,
    slug: pickLocalizedValue(raw.link_rewrite),
    parentId: raw.id_parent ? Number.parseInt(raw.id_parent, 10) : undefined,
    image: buildImageUrl("categories", categoryId, imageId),
  } satisfies Category;
}

export async function fetchCategories(): Promise<Category[]> {
  const payload = await prestashopRequest<CategoriesResponse>("/api/categories", {
    searchParams: {
      display: "full",
      "filter[active]": 1,
      sort: "id_ASC",
    },
  });

  const raws = payload.categories ?? []; // when listing
  return ensureArray(raws).map(mapCategory).filter((category) => category.id !== 0);
}

export async function fetchCategoryById(id: number): Promise<Category | null> {
  const payload = await prestashopRequest<CategoriesResponse>(`/api/categories/${id}`);
  const raw = payload.category;
  if (!raw) {
    return null;
  }
  return mapCategory(raw);
}


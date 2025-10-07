import { getPrestashopConfig } from "../config";

interface LocalizedValue {
  id: string;
  value: string;
}

type LocalizedField = string | LocalizedValue[] | null | undefined;

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

export function pickLocalizedValue(field: LocalizedField, fallback?: string): string {
  if (!field) {
    return fallback ?? "";
  }

  if (typeof field === "string") {
    return field;
  }

  const { defaultLanguageId } = getPrestashopConfig();
  const match = field.find((item) => Number.parseInt(item.id, 10) === defaultLanguageId);
  if (match) {
    return match.value;
  }
  return field[0]?.value ?? fallback ?? "";
}

export function buildImageUrl(
  resource: "categories" | "products",
  resourceId: number,
  imageId?: number | null,
): string | null {
  if (!imageId) {
    return null;
  }
  const { baseUrl, apiKey } = getPrestashopConfig();
  const normalizedBase = ensureTrailingSlash(baseUrl);
  const baseHasApiSuffix = normalizedBase.toLowerCase().endsWith("/api/");
  const path = baseHasApiSuffix
    ? `images/${resource}/${resourceId}/${imageId}`
    : `api/images/${resource}/${resourceId}/${imageId}`;
  const url = new URL(path, normalizedBase);
  url.searchParams.set("ws_key", apiKey);
  return url.toString();
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseFloat(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

export function ensureArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (value == null) {
    return [];
  }
  return [value];
}


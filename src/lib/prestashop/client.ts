import { getPrestashopConfig } from "../config";

export interface PrestashopRequestOptions extends RequestInit {
  searchParams?: Record<string, string | number | undefined | null>;
  rawBody?: string;
}

export class PrestashopHttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload?: unknown
  ) {
    super(message);
    this.name = "PrestashopHttpError";
  }
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

function buildUrl(
  path: string,
  searchParams?: PrestashopRequestOptions["searchParams"]
): URL {
  const { baseUrl } = getPrestashopConfig();
  const normalizedBase = ensureTrailingSlash(baseUrl);
  const baseHasApiSuffix = normalizedBase.toLowerCase().endsWith("/api/");

  let normalizedPath = path.replace(/^\/+/, "");
  if (baseHasApiSuffix && normalizedPath.toLowerCase().startsWith("api/")) {
    normalizedPath = normalizedPath.substring(4);
  }

  const url = new URL(normalizedPath, normalizedBase);

  const params = new URLSearchParams();
  params.set("output_format", "JSON");
  // Include ws_key to mirror browser calls and avoid environments that strip Authorization headers
  params.set("ws_key", getPrestashopConfig().apiKey);
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value === undefined || value === null || value === "") {
        continue;
      }
      params.set(key, String(value));
    }
  }
  url.search = params.toString();
  return url;
}

function getAuthHeader(): string {
  const { apiKey } = getPrestashopConfig();
  const encoded = Buffer.from(`${apiKey}:`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

export async function prestashopRequest<T = unknown>(
  path: string,
  { searchParams, rawBody, headers, ...init }: PrestashopRequestOptions = {}
): Promise<T> {
  const url = buildUrl(path, searchParams);
  console.log("Requesting", url.toString());
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", getAuthHeader());
  }
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (rawBody && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/xml");
  }

  const response = await fetch(url, {
    ...init,
    headers: requestHeaders,
    body: rawBody ?? init.body,
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;
  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    const textPayload = await response.text().catch(() => null);
    if (typeof textPayload === "string") {
      try {
        payload = JSON.parse(textPayload);
      } catch {
        payload = textPayload;
      }
    } else {
      payload = textPayload;
    }
  }

  if (!response.ok) {
    throw new PrestashopHttpError(
      `PrestaShop request failed: ${response.status} ${response.statusText}`,
      response.status,
      payload
    );
  }

  return payload as T;
}

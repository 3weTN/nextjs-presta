export interface PrestashopEnvironmentConfig {
  baseUrl: string;
  apiKey: string;
  defaultLanguageId: number;
  defaultCurrencyId: number;
  defaultCountryId?: number;
  defaultCustomerId?: number;
  defaultGuestId?: number;
  defaultCarrierId?: number;
  defaultShopId?: number;
  defaultShopGroupId?: number;
  defaultPaymentModule?: string;
}

type RequiredKey = "PRESTASHOP_API_URL" | "PRESTASHOP_API_KEY";

function readRequiredEnv(key: RequiredKey): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
}

function readOptionalNumericEnv(key: string): number | undefined {
  const value = process.env[key];
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number.`);
  }
  return parsed;
}

function readNumericEnv(key: string, fallback: number): number {
  const value = process.env[key];
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number.`);
  }
  return parsed;
}

let cachedConfig: PrestashopEnvironmentConfig | null = null;

export function getPrestashopConfig(): PrestashopEnvironmentConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const baseUrl = readRequiredEnv("PRESTASHOP_API_URL").replace(/\/$/, "");
  const apiKey = readRequiredEnv("PRESTASHOP_API_KEY");

  cachedConfig = {
    baseUrl,
    apiKey,
    defaultLanguageId: readNumericEnv("PRESTASHOP_DEFAULT_LANGUAGE_ID", 1),
    defaultCurrencyId: readNumericEnv("PRESTASHOP_DEFAULT_CURRENCY_ID", 1),
    defaultCountryId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_COUNTRY_ID"),
    defaultCustomerId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_CUSTOMER_ID"),
    defaultGuestId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_GUEST_ID"),
    defaultCarrierId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_CARRIER_ID"),
    defaultShopId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_SHOP_ID"),
    defaultShopGroupId: readOptionalNumericEnv("PRESTASHOP_DEFAULT_SHOP_GROUP_ID"),
    defaultPaymentModule: process.env.PRESTASHOP_DEFAULT_PAYMENT_MODULE?.trim(),
  } satisfies PrestashopEnvironmentConfig;

  return cachedConfig;
}


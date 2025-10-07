const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_LOCALE ?? "en-US";
const DEFAULT_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY_CODE ?? "EUR";

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string, options: Intl.NumberFormatOptions = {}) {
  const cacheKey = `${currency}-${JSON.stringify(options)}`;
  const cached = formatterCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  });
  formatterCache.set(cacheKey, formatter);
  return formatter;
}

export function formatCurrency(amount: number, currency = DEFAULT_CURRENCY, options?: Intl.NumberFormatOptions) {
  return getFormatter(currency, options).format(amount);
}

export function getCurrencyFormatter(currency = DEFAULT_CURRENCY, options?: Intl.NumberFormatOptions) {
  return getFormatter(currency, options);
}

export function getDefaultCurrency() {
  return DEFAULT_CURRENCY;
}

export function getDefaultLocale() {
  return DEFAULT_LOCALE;
}

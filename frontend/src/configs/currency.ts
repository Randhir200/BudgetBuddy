export const currencyCode = import.meta.env.VITE_CURRENCY_CODE || 'INR';
export const currencyLocale = import.meta.env.VITE_CURRENCY_LOCALE || (currencyCode === 'INR' ? 'en-IN' : 'en-US');

export function formatCurrency(value: number, currency = currencyCode, locale = currencyLocale, maximumFractionDigits = 0) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits,
  }).format(Number(value || 0));
}

export function getCurrencySymbol(currency = currencyCode, locale = currencyLocale) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value || currency;
}

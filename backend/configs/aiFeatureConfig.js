const enabled = process.env.AI_FEATURES_ENABLED !== 'false';
const currency = process.env.AI_CURRENCY || 'INR';
const currencyLocale = process.env.AI_CURRENCY_LOCALE || (currency === 'INR' ? 'en-IN' : 'en-US');
const currencySymbol = new Intl.NumberFormat(currencyLocale, { style: 'currency', currency })
    .formatToParts(0).find((part) => part.type === 'currency')?.value || currency;

module.exports = {
    enabled,
    provider: process.env.AI_PROVIDER || 'openai',
    model: process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini',
    currency,
    currencyLocale,
    currencySymbol,
    maxDailyRequests: Math.max(1, Number(process.env.AI_MAX_DAILY_REQUESTS || 20)),
    cacheHours: Math.max(1, Number(process.env.AI_CACHE_HOURS || 24)),
    maxQuestionLength: Math.max(100, Number(process.env.AI_MAX_QUESTION_LENGTH || 400)),
    maxReceiptBytes: Math.max(100_000, Number(process.env.AI_MAX_RECEIPT_BYTES || 700_000)),
    maxOutputTokens: Math.max(100, Number(process.env.AI_MAX_OUTPUT_TOKENS || 350)),
    hasApiKey: Boolean(process.env.OPENAI_API_KEY),
};

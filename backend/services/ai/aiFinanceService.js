const OpenAI = require('openai');
const mongoose = require('mongoose');
const Expense = require('../../models/expenseModel');
const Income = require('../../models/incomeModel');
const ExpenseType = require('../../models/expenseTypeModel');
const AIResponseCache = require('../../models/aiResponseCacheModel');
const AIUsage = require('../../models/aiUsageModel');
const config = require('../../configs/aiFeatureConfig');
const { getDateRange, isExpense, sanitizeReceiptResult, stableHash } = require('../../utils/aiFinanceHelpers');

let client;
const appError = (message, statusCode) => Object.assign(new Error(message), { statusCode });

function assertAIConfigured() {
    if (!config.enabled) throw appError('AI features are disabled by configuration.', 503);
    if (!config.hasApiKey) throw appError('AI is not configured. Add OPENAI_API_KEY to the backend environment.', 503);
    if (config.provider !== 'openai') throw appError(`AI provider "${config.provider}" is not supported yet.`, 503);
    if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    return client;
}

async function getDailyUsage(userId) {
    const now = new Date();
    const dayKey = now.toISOString().slice(0, 10);
    const resetAt = new Date(`${dayKey}T00:00:00.000Z`);
    resetAt.setUTCDate(resetAt.getUTCDate() + 1);
    const usage = await AIUsage.findOne({ userId, dayKey }).lean();
    const used = Number(usage?.requestCount || 0);
    return {
        used,
        limit: config.maxDailyRequests,
        remaining: Math.max(0, config.maxDailyRequests - used),
        resetAt: resetAt.toISOString(),
        resetTimezone: 'UTC',
    };
}

function normalizeCurrency(value) {
    if (typeof value === 'string') {
        return config.currency === 'USD' ? value : value.replace(/\$\s?(?=\d)/g, `${config.currencySymbol}`);
    }
    if (Array.isArray(value)) return value.map(normalizeCurrency);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeCurrency(item)]));
    }
    return value;
}

async function callModel({ userId, action, cacheInput, messages, json = true, maxTokens = config.maxOutputTokens, temperature }) {
    const openai = assertAIConfigured();
    const cacheKey = stableHash({ action, model: config.model, input: cacheInput });
    const cached = await AIResponseCache.findOne({ userId, cacheKey, expiresAt: { $gt: new Date() } }).lean();
    if (cached) return { ...cached.response, cached: true };

    const now = new Date();
    const dayKey = now.toISOString().slice(0, 10);
    const expiresAt = new Date(now.getTime() + 46 * 24 * 60 * 60 * 1000);
    const usage = await AIUsage.findOneAndUpdate(
        { userId, dayKey },
        { $inc: { requestCount: 1 }, $setOnInsert: { expiresAt } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (usage.requestCount > config.maxDailyRequests) {
        await AIUsage.updateOne({ userId, dayKey }, { $inc: { requestCount: -1 } });
        throw appError('Daily AI request limit reached. Please try again tomorrow.', 429);
    }

    try {
        const completion = await openai.chat.completions.create({
            model: config.model,
            messages,
            max_tokens: maxTokens,
            ...(temperature !== undefined ? { temperature } : {}),
            ...(json ? { response_format: { type: 'json_object' } } : {}),
        });
        const text = completion.choices?.[0]?.message?.content || '';
        const value = normalizeCurrency(json ? JSON.parse(text) : { answer: text.trim() });
        const response = { ...value, cached: false };
        await AIResponseCache.updateOne(
            { userId, cacheKey },
            { $set: { response, expiresAt: new Date(Date.now() + config.cacheHours * 60 * 60 * 1000) } },
            { upsert: true }
        );
        return response;
    } catch (error) {
        if (error.statusCode) throw error;
        console.error('AI request failed:', error.message);
        throw appError('AI could not complete this request. Please try again later.', 502);
    }
}

async function getPeriodData(userId, firstDate, lastDate) {
    const range = getDateRange(firstDate, lastDate);
    const [expenseFacets, incomeTotals] = await Promise.all([
        Expense.aggregate([
            { $match: { userId, createdAt: { $gte: range.start, $lte: range.end }, type: { $not: /income|credit|credited|received|^savings?$|^save$/i } } },
            { $facet: {
                totals: [{ $group: {
                    _id: null,
                    totalExpense: { $sum: '$price' },
                    expenseCount: { $sum: 1 },
                    reviewCount: { $sum: { $cond: [{ $lt: [{ $ifNull: ['$confidence', 1] }, 0.85] }, 1, 0] } },
                } }],
                topCategories: [{ $group: { _id: { $ifNull: ['$category', 'Other'] }, amount: { $sum: '$price' } } }, { $sort: { amount: -1 } }, { $limit: 8 }, { $project: { _id: 0, category: '$_id', amount: { $round: ['$amount', 0] } } }],
                topMerchants: [{ $group: { _id: { $ifNull: ['$merchant', 'Unknown'] }, amount: { $sum: '$price' } } }, { $sort: { amount: -1 } }, { $limit: 5 }, { $project: { _id: 0, merchant: '$_id', amount: { $round: ['$amount', 0] } } }],
                dailySpending: [{ $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } }, amount: { $sum: '$price' } } }, { $sort: { _id: 1 } }, { $project: { _id: 0, date: '$_id', amount: { $round: ['$amount', 0] } } }],
            } },
        ]),
        Income.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId), dateRecieved: { $gte: range.start, $lte: range.end } } },
            { $group: { _id: null, totalIncome: { $sum: '$amount' }, incomeCount: { $sum: 1 } } },
        ]),
    ]);
    const facets = expenseFacets[0] || {};
    const expenses = facets.totals?.[0] || {};
    const income = incomeTotals[0] || {};
    const snapshot = {
        totalExpense: Number(expenses.totalExpense || 0),
        totalIncome: Number(income.totalIncome || 0),
        net: Number(income.totalIncome || 0) - Number(expenses.totalExpense || 0),
        expenseCount: Number(expenses.expenseCount || 0),
        incomeCount: Number(income.incomeCount || 0),
        reviewCount: Number(expenses.reviewCount || 0),
        topCategories: facets.topCategories || [],
        topMerchants: facets.topMerchants || [],
        dailySpending: facets.dailySpending || [],
    };
    return { ...range, snapshot };
}

function monthlySummary(userId, data) {
    const startLabel = data.start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const endLabel = data.end.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const period = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
    return callModel({
        userId,
        action: 'summary',
        cacheInput: { period, currency: config.currency, snapshot: data.snapshot },
        messages: [
            { role: 'system', content: `You are Capital Care, a careful personal-finance explainer. Use only supplied aggregate data, do not invent facts or give investment/tax advice. All monetary amounts are in ${config.currency}; format them with ${config.currencySymbol} and never use the dollar sign unless the configured currency is USD. Return JSON with keys: headline (one sentence), summary (2-3 short sentences), observations (array of at most 3 strings), period.` },
            { role: 'user', content: JSON.stringify({ period, currency: config.currency, data: data.snapshot }) },
        ],
        maxTokens: 240,
    }).then((result) => ({ ...result, period, source: 'monthly-aggregates' }));
}

async function yearlySummary(userId, requestedYear) {
    const year = Number(requestedYear);
    const currentYear = new Date().getFullYear();
    if (!Number.isInteger(year) || year < 2000 || year > currentYear) {
        throw appError(`Choose a year from 2000 to ${currentYear}.`, 400);
    }
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);
    const asOf = new Date();
    asOf.setHours(23, 59, 59, 999);
    const actualEnd = year === currentYear ? asOf : end;
    const previousStart = new Date(year - 1, 0, 1);
    const previousEnd = year === currentYear ? new Date(year - 1, asOf.getMonth(), asOf.getDate(), 23, 59, 59, 999) : new Date(year - 1, 11, 31, 23, 59, 59, 999);
    const [data, previousData] = await Promise.all([
        getPeriodData(userId, start, actualEnd),
        getPeriodData(userId, previousStart, previousEnd),
    ]);
    const months = new Map();
    for (const day of data.snapshot.dailySpending) {
        const month = day.date.slice(0, 7);
        months.set(month, (months.get(month) || 0) + Number(day.amount || 0));
    }
    const monthlySpending = Array.from({ length: 12 }, (_, index) => {
        const month = `${year}-${String(index + 1).padStart(2, '0')}`;
        return { month, spending: Math.round(months.get(month) || 0) };
    });
    const yearlyData = {
        year,
        coverage: year === currentYear ? `Year to date through ${actualEnd.toLocaleDateString('en-IN')}` : `Full year ${year}`,
        currency: config.currency,
        totals: {
            income: data.snapshot.totalIncome,
            spending: data.snapshot.totalExpense,
            net: data.snapshot.net,
            transactionCount: data.snapshot.expenseCount,
            reviewCount: data.snapshot.reviewCount,
        },
        previousYear: {
            year: year - 1,
            income: previousData.snapshot.totalIncome,
            spending: previousData.snapshot.totalExpense,
            net: previousData.snapshot.net,
        },
        monthlySpending,
        topCategories: data.snapshot.topCategories,
        topMerchants: data.snapshot.topMerchants,
    };
    const result = await callModel({
        userId,
        action: 'year-summary',
        cacheInput: yearlyData,
        messages: [
            { role: 'system', content: `You are Capital Care, a careful personal-finance explainer. Summarize the selected year's supplied aggregates and monthly spending trend. Compare with the previous year only where both values are present. Use only supplied data; do not invent facts or give investment/tax advice. All money is in ${config.currency}; use ${config.currencySymbol}, never $ unless the configured currency is USD. Return JSON with keys: headline (one sentence), summary (2-3 short sentences), observations (array of at most 4 concise strings), period.` },
            { role: 'user', content: JSON.stringify(yearlyData) },
        ],
        maxTokens: 280,
    });
    return { ...result, period: String(year), year };
}

async function answerQuestion(userId, data, question) {
    const cleanQuestion = String(question || '').trim().slice(0, config.maxQuestionLength);
    if (!cleanQuestion) throw appError('Please enter a question.', 400);
    return callModel({
        userId,
        action: 'question',
        cacheInput: { question: cleanQuestion.toLowerCase(), currency: config.currency, snapshot: data.snapshot, start: data.start, end: data.end },
        messages: [
            { role: 'system', content: `Answer using only the supplied personal-finance aggregates. All amounts are in ${config.currency}; format them with ${config.currencySymbol} and never use the dollar sign unless the configured currency is USD. Do not infer missing transactions, expose data outside these aggregates, or provide investment/tax advice. If the data cannot answer, say what is missing. Keep the answer concise and return JSON with one key: answer.` },
            { role: 'user', content: JSON.stringify({ question: cleanQuestion, period: { start: data.start, end: data.end }, currency: config.currency, data: data.snapshot }) },
        ],
        maxTokens: 180,
    }).then((result) => ({ ...result, period: { firstDate: data.start, lastDate: data.end } }));
}

async function getAnomalies(userId, firstDate, lastDate) {
    const current = await getPeriodData(userId, firstDate, lastDate);
    const baselineStart = new Date(current.start);
    baselineStart.setMonth(baselineStart.getMonth() - 3);
    const historical = await Expense.find({ userId, createdAt: { $gte: baselineStart, $lt: current.start } })
        .select('type category price merchant createdAt').limit(15000).lean();
    const baseline = new Map();
    for (const expense of historical.filter(isExpense)) {
        const category = expense.category || 'Other';
        const amount = Number(expense.price || 0);
        const entry = baseline.get(category) || { total: 0, count: 0 };
        entry.total += amount;
        entry.count += 1;
        baseline.set(category, entry);
    }
    const currentByCategory = new Map(current.snapshot.topCategories.map((item) => [item.category, item.amount]));
    const anomalies = [];
    for (const [category, amount] of currentByCategory) {
        const prior = baseline.get(category);
        if (!prior || prior.count < 2) continue;
        const monthlyAverage = prior.total / 3;
        if (amount >= Math.max(monthlyAverage * 1.75, monthlyAverage + 750)) {
            anomalies.push({ category, currentAmount: amount, previousMonthlyAverage: Math.round(monthlyAverage), changePercent: monthlyAverage ? Math.round(((amount - monthlyAverage) / monthlyAverage) * 100) : null });
        }
    }
    return { anomalies: anomalies.sort((a, b) => b.currentAmount - a.currentAmount).slice(0, 5), comparisonMonths: 3, period: { firstDate: current.start, lastDate: current.end } };
}

async function getBudgetGuidance(userId) {
    const end = new Date();
    end.setDate(1); end.setHours(0, 0, 0, 0);
    const start = new Date(end); start.setMonth(start.getMonth() - 3);
    const expenses = await Expense.find({ userId, createdAt: { $gte: start, $lt: end } }).select('type category price').limit(15000).lean();
    const totals = new Map();
    for (const expense of expenses.filter(isExpense)) totals.set(expense.category || 'Other', (totals.get(expense.category || 'Other') || 0) + Number(expense.price || 0));
    const guidance = [...totals].map(([category, total]) => ({ category, threeMonthAverage: Math.round(total / 3), suggestedMonthlyLimit: Math.round((total / 3) * 0.9) })).sort((a, b) => b.threeMonthAverage - a.threeMonthAverage).slice(0, 6);
    return { guidance, method: 'Suggested limits are 90% of each category’s average monthly spending over the last three complete months.', period: { firstDate: start, lastDate: end } };
}

async function suggestCategory(userId, expenseId) {
    if (!expenseId) throw appError('Expense id is required.', 400);
    const expense = await Expense.findOne({ _id: expenseId, userId }).select('merchant item type category price').lean();
    if (!expense) throw appError('Expense not found.', 404);
    const configs = await ExpenseType.find({ userId }).select('type categories').lean();
    const categories = configs.flatMap((configItem) => (configItem.categories || []).filter((category) => category.isActive !== false).map((category) => ({ type: configItem.type, category: category.name })));
    if (!categories.length) throw appError('Add expense categories before requesting a suggestion.', 400);
    const result = await callModel({
        userId,
        action: 'category-suggestion',
        cacheInput: { expense, categories, currency: config.currency },
        messages: [
            { role: 'system', content: `Suggest one category only from the allowed list. Transaction amounts are in ${config.currency}. Return JSON: {"type":"...","category":"...","reason":"..."}. Never create a new category. Do not infer personal details.` },
            { role: 'user', content: JSON.stringify({ transaction: expense, currency: config.currency, allowedCategories: categories }) },
        ],
        maxTokens: 100,
    });
    const valid = categories.some((item) => item.type === result.type && item.category === result.category);
    if (!valid) return { suggestion: null, message: 'AI returned a category outside the allowed list.' };
    return { suggestion: { type: result.type, category: result.category, reason: String(result.reason || '').slice(0, 180) }, cached: result.cached };
}

async function suggestTransactionClassification(userId, description, amount, merchant = '') {
    const cleanDescription = String(description || '').trim().slice(0, config.maxQuestionLength);
    if (cleanDescription.length < 3) throw appError('Describe the transaction in a few words first.', 400);
    const numericAmount = Number(amount);
    const cleanAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : null;
    const cleanMerchant = String(merchant || '').trim().slice(0, 120);
    const configs = await ExpenseType.find({ userId }).select('type categories').lean();
    const allowed = configs.flatMap((item) => (item.categories || [])
        .filter((category) => category.isActive !== false)
        .map((category) => ({ type: item.type, category: category.name, description: category.description || '' })));
    if (!allowed.length) throw appError('Add expense categories before requesting a suggestion.', 400);
    const standardTypes = new Set(['Needs', 'Wants', 'Savings', 'Ignore']);
    const standardOptions = allowed.filter((item) => standardTypes.has(item.type));
    const classificationOptions = standardOptions.length ? standardOptions : allowed;

    const result = await callModel({
        userId,
        action: 'transaction-classification-v3',
        cacheInput: { description: cleanDescription.toLowerCase(), merchant: cleanMerchant.toLowerCase(), amount: cleanAmount, allowed: classificationOptions, currency: config.currency },
        messages: [
            { role: 'system', content: `Classify a personal expense using the supplied allowed types and categories. The type must describe the financial nature of the expense, never an event, person, destination, or merchant name. When standard types are available, use their meanings: Needs = essential, Wants = discretionary including leisure travel and optional housing, Savings = saving or investing, Ignore = not an expense. Follow the user's stated intent: if they say an expense is unnecessary, discretionary, or explicitly not a Need, choose Wants when available, even if the item is normally essential (for example rent). Do not assume every rent payment is a Need. If the best-fitting category does not exist under the chosen type, propose a concise new category name under that type and set "newCategory": true. Do not create a new type when a standard type is available. Prioritize the transaction description and explicit user intent; use merchant only as supporting context and amount only as context. Do not invent an event the user did not mention. If uncertain, choose the closest type and explain briefly. Do not infer personal details. Money is in ${config.currency}. Return JSON only: {"type":"...","category":"...","newCategory":true|false,"reason":"..."}.` },
            { role: 'user', content: JSON.stringify({ description: cleanDescription, merchant: cleanMerchant || null, amount: cleanAmount, currency: config.currency, allowed: classificationOptions }) },
        ],
        maxTokens: 120,
        temperature: 0.1,
    });
    const validType = classificationOptions.some((item) => item.type === result.type);
    const categoryExists = classificationOptions.some((item) => item.type === result.type && item.category.toLowerCase() === String(result.category || '').trim().toLowerCase());
    const category = String(result.category || '').trim().slice(0, 80);
    if (!validType || !category) return { suggestion: null, message: 'No suitable type was found in your expense types.' };
    return {
        suggestion: {
            type: result.type,
            category,
            newCategory: !categoryExists,
            reason: String(result.reason || '').slice(0, 180),
        },
        cached: result.cached,
    };
}

async function searchTransactions(userId, query) {
    const cleanQuery = String(query || '').trim().slice(0, config.maxQuestionLength);
    if (!cleanQuery) throw appError('Enter a transaction search.', 400);
    const filterResult = await callModel({
        userId,
        action: 'search-parse',
        cacheInput: { query: cleanQuery.toLowerCase(), currency: config.currency },
        messages: [
            { role: 'system', content: `Convert a natural-language personal transaction search into JSON only: {"terms":["..."],"minAmount":number|null,"maxAmount":number|null,"month":"YYYY-MM"|null}. Amounts are in ${config.currency}; interpret the configured currency symbol accordingly. terms must be literal merchant/category/item keywords. Never return Mongo syntax or other fields.` },
            { role: 'user', content: JSON.stringify({ query: cleanQuery, currency: config.currency }) },
        ],
        maxTokens: 100,
    });
    const amount = {};
    if (Number.isFinite(Number(filterResult.minAmount))) amount.$gte = Math.max(0, Number(filterResult.minAmount));
    if (Number.isFinite(Number(filterResult.maxAmount))) amount.$lte = Math.max(0, Number(filterResult.maxAmount));
    const clauses = [{ userId, type: { $not: /income|credit|credited|received|^savings?$|^save$/i } }];
    if (Object.keys(amount).length) clauses[0].price = amount;
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(filterResult.month || '')) {
        const [year, month] = filterResult.month.split('-').map(Number);
        clauses[0].createdAt = { $gte: new Date(year, month - 1, 1), $lt: new Date(year, month, 1) };
    }
    const terms = Array.isArray(filterResult.terms) ? filterResult.terms.filter((term) => typeof term === 'string').slice(0, 5) : [];
    if (terms.length) clauses.push({ $or: terms.map((term) => {
        const safe = term.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(safe, 'i');
        return { $or: [{ merchant: regex }, { category: regex }, { item: regex }, { type: regex }] };
    }) });
    const results = await Expense.find({ $and: clauses }).select('merchant item category type price createdAt').sort({ createdAt: -1 }).limit(30).lean();
    return { results, count: results.length, parsedFilters: { terms, minAmount: amount.$gte ?? null, maxAmount: amount.$lte ?? null, month: filterResult.month || null } };
}

async function extractReceipt(userId, imageData, mimeType) {
    assertAIConfigured();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) throw appError('Upload a JPG, PNG, or WebP receipt image.', 400);
    const rawBase64 = String(imageData || '').replace(/^data:image\/(?:jpeg|png|webp);base64,/, '');
    if (!rawBase64 || Buffer.byteLength(rawBase64, 'base64') > config.maxReceiptBytes) throw appError('Receipt image is empty or exceeds the configured size limit.', 413);
    return callModel({
        userId,
        action: 'receipt-extract',
        cacheInput: { hash: stableHash(rawBase64), mimeType, currency: config.currency },
        messages: [
            { role: 'system', content: `Read the receipt and extract only visible transaction fields. Return JSON {merchant,date,amount,category,description,confidence}. Return amount as a plain number in ${config.currency}, with no currency conversion. Use YYYY-MM-DD for date; use null if uncertain. Do not invent missing values.` },
            { role: 'user', content: [
                { type: 'text', text: 'Extract the receipt fields for the user to review. Do not save or submit anything.' },
                { type: 'image_url', image_url: { url: `data:${mimeType};base64,${rawBase64}`, detail: 'low' } },
            ] },
        ],
        maxTokens: 150,
    }).then((result) => ({ receipt: sanitizeReceiptResult(result), cached: result.cached }));
}

module.exports = { getDailyUsage, getPeriodData, monthlySummary, yearlySummary, answerQuestion, getAnomalies, getBudgetGuidance, suggestCategory, suggestTransactionClassification, searchTransactions, extractReceipt };

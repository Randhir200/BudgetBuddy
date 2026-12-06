const crypto = require('crypto');

const isExpense = (record) => !/income|credit|credited|received|^savings?$|^save$/i.test(String(record.type || '').trim());

function getDateRange(firstDate, lastDate) {
    const start = firstDate ? new Date(firstDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = lastDate ? new Date(lastDate) : new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
        const error = new Error('Please provide a valid date range.');
        error.statusCode = 400;
        throw error;
    }
    const maxRangeMs = 366 * 24 * 60 * 60 * 1000;
    if (end - start > maxRangeMs) {
        const error = new Error('AI requests can cover at most 12 months.');
        error.statusCode = 400;
        throw error;
    }
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return { start, end };
}

function buildFinanceSnapshot(expenses, incomes) {
    const spend = expenses.filter(isExpense);
    const totalExpense = spend.reduce((sum, record) => sum + Number(record.price || 0), 0);
    const totalIncome = incomes.reduce((sum, record) => sum + Number(record.amount || 0), 0);
    const byCategory = new Map();
    const byMerchant = new Map();
    const byDay = new Map();

    for (const record of spend) {
        const category = record.category || 'Other';
        const merchant = record.merchant || 'Unknown';
        const amount = Number(record.price || 0);
        byCategory.set(category, (byCategory.get(category) || 0) + amount);
        byMerchant.set(merchant, (byMerchant.get(merchant) || 0) + amount);
        const key = new Date(record.createdAt).toISOString().slice(0, 10);
        byDay.set(key, (byDay.get(key) || 0) + amount);
    }

    return {
        totalExpense,
        totalIncome,
        net: totalIncome - totalExpense,
        expenseCount: spend.length,
        incomeCount: incomes.length,
        topCategories: [...byCategory].map(([category, amount]) => ({ category, amount: Math.round(amount) })).sort((a, b) => b.amount - a.amount).slice(0, 8),
        topMerchants: [...byMerchant].map(([merchant, amount]) => ({ merchant, amount: Math.round(amount) })).sort((a, b) => b.amount - a.amount).slice(0, 5),
        dailySpending: [...byDay].map(([date, amount]) => ({ date, amount: Math.round(amount) })).sort((a, b) => a.date.localeCompare(b.date)),
        reviewCount: spend.filter((record) => Number(record.confidence ?? 1) < 0.85).length,
    };
}

function stableHash(value) {
    return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function sanitizeReceiptResult(value) {
    const amount = value?.amount === null || value?.amount === undefined || value?.amount === '' ? null : Number(value.amount);
    return {
        merchant: String(value?.merchant || '').slice(0, 120),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(value?.date || '')) ? value.date : '',
        amount: amount !== null && Number.isFinite(amount) && amount >= 0 ? amount : null,
        category: String(value?.category || '').slice(0, 80),
        description: String(value?.description || '').slice(0, 240),
        confidence: Math.min(1, Math.max(0, Number(value?.confidence) || 0)),
    };
}

module.exports = { isExpense, getDateRange, buildFinanceSnapshot, stableHash, sanitizeReceiptResult };

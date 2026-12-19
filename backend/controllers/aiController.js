const { catchAsync } = require('../utils/catchAsync');
const { responseJson } = require('../utils/responseJson');
const config = require('../configs/aiFeatureConfig');
const aiFinanceService = require('../services/ai/aiFinanceService');
const AppError = require('../utils/appError');

const actions = {
    summary: (userId, body) => aiFinanceService.getPeriodData(userId, body.firstDate, body.lastDate)
        .then((data) => aiFinanceService.monthlySummary(userId, data)),
    'year-summary': (userId, body) => aiFinanceService.yearlySummary(userId, body.year),
    ask: (userId, body) => aiFinanceService.getPeriodData(userId, body.firstDate, body.lastDate)
        .then((data) => aiFinanceService.answerQuestion(userId, data, body.question)),
    anomalies: (userId, body) => aiFinanceService.getAnomalies(userId, body.firstDate, body.lastDate),
    budget: (userId) => aiFinanceService.getBudgetGuidance(userId),
    category: (userId, body) => aiFinanceService.suggestCategory(userId, body.expenseId),
    'classify-transaction': (userId, body) => aiFinanceService.suggestTransactionClassification(userId, body.description, body.amount, body.merchant),
    search: (userId, body) => aiFinanceService.searchTransactions(userId, body.query),
    receipt: (userId, body) => aiFinanceService.extractReceipt(userId, body.imageData, body.mimeType),
};

exports.status = catchAsync(async (req, res) => {
    const usage = await aiFinanceService.getDailyUsage(req.user.id);
    responseJson(res, 200, 'AI feature status', {
        enabled: config.enabled && config.hasApiKey && config.provider === 'openai',
        provider: config.provider,
        model: config.model,
        currency: config.currency,
        currencyLocale: config.currencyLocale,
        currencySymbol: config.currencySymbol,
        usage,
        features: ['summary', 'year-summary', 'ask', 'anomalies', 'budget', 'category', 'classify-transaction', 'search', 'receipt'],
    });
});

exports.run = catchAsync(async (req, res, next) => {
    const { action } = req.body || {};
    if (!actions[action]) return next(new AppError('Unknown AI action.', 400));
    try {
        const data = await actions[action](req.user.id, req.body);
        return responseJson(res, 200, 'AI request completed', data);
    } catch (error) {
        return next(new AppError(error.message || 'AI request failed.', error.statusCode || 500));
    }
});

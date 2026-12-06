const mongoose = require('mongoose');

const aiUsageSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    dayKey: { type: String, required: true },
    requestCount: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
}, { timestamps: true });

aiUsageSchema.index({ userId: 1, dayKey: 1 }, { unique: true });
aiUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('AIUsage', aiUsageSchema, 'AIUsage');

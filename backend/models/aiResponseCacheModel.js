const mongoose = require('mongoose');

const aiResponseCacheSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    cacheKey: { type: String, required: true },
    response: { type: mongoose.Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true },
}, { timestamps: true });

aiResponseCacheSchema.index({ userId: 1, cacheKey: 1 }, { unique: true });
aiResponseCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('AIResponseCache', aiResponseCacheSchema, 'AIResponseCache');

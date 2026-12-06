const express = require('express');
const { status, run } = require('../controllers/aiController');

const aiRoute = express.Router();
aiRoute.get('/status', status);
aiRoute.post('/run', run);

module.exports = aiRoute;

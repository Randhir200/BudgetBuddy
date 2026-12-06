const express = require('express');
const expenseRoute = require('./expenseRoute');
const expenseTypeRoute = require('./expenseTypeRoute');
const incomeRoute = require('./incomeRoute');
const insightRoute = require('./insightRoute');
const aiRoute = require('./aiRoute');
const { protect, attachUserId } = require('../middlewares/authMiddleware');
const masterRoute = express.Router();

masterRoute.use(protect, attachUserId);

masterRoute.use('/expense', expenseRoute);
masterRoute.use('/expenseType', expenseTypeRoute);
masterRoute.use('/income', incomeRoute );
masterRoute.use('/insight', insightRoute );
masterRoute.use('/ai', aiRoute);

module.exports = masterRoute;

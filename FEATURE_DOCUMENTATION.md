# BudgetBuddy Feature Documentation

This document summarizes the features currently implemented in BudgetBuddy based on the existing frontend and backend code.

## Project Overview

BudgetBuddy is a personal finance tracking application built with:

- Frontend: React, TypeScript, Vite, Material UI, Redux Toolkit, ECharts
- Backend: Node.js, Express, MongoDB, Mongoose
- Authentication: Google OAuth login with app-issued bearer tokens
- Integrations: Gmail read-only integration for HDFC transaction email import

The application currently focuses on expense tracking, category/type configuration, insights dashboards, merchant analysis, and Gmail-based transaction ingestion.

## Authentication

### Google Login

Users sign in through Google OAuth from the `/login` page.

Implemented flow:

- Frontend starts login through `startGoogleLogin()`.
- Backend route `/auth/google/login` redirects the user to Google.
- Backend callback `/auth/google/login/callback` verifies the Google identity.
- User records are created or updated in MongoDB.
- Backend issues an application token.
- Frontend receives the token on `/auth/callback` and stores it in `localStorage` as `auth-token`.

Relevant files:

- `frontend/src/pages/Login.tsx`
- `frontend/src/pages/AuthCallback.tsx`
- `frontend/src/configs/apiClient.ts`
- `backend/controllers/gmailService/gmailController.js`
- `backend/models/userModel.js`
- `backend/utils/appToken.js`

### Protected API Access

Most application API routes are protected by bearer token authentication.

Implemented behavior:

- Frontend attaches `Authorization: Bearer <token>` through Axios interceptor.
- Backend verifies the token in `protect`.
- Backend attaches the authenticated user id into `req.query.userId` and `req.body.userId`.

Relevant files:

- `frontend/src/configs/apiClient.ts`
- `backend/middlewares/authMiddleware.js`
- `backend/routes/masterRoute.js`

## App Layout and Navigation

The main application uses protected routes inside a dashboard layout.

Implemented routes:

- `/login` - Google login page
- `/auth/callback` - OAuth token callback handler
- `/signup` - Signup page scaffold
- `/` - Insight dashboard
- `/expense` - Expense management
- `/expenseType` - Expense type/category configuration
- `/income` - Income page
- `*` - Page not found

The dashboard layout supports light/dark mode toggling through Material UI theme state.

Relevant files:

- `frontend/src/App.tsx`
- `frontend/src/components/Common/DashboardLayout.tsx`
- `frontend/src/components/Common/PrivateRoute.tsx`
- `frontend/src/components/Common/SideMenu.tsx`
- `frontend/src/components/Common/TopBar.tsx`

## Expense Management

### Add Expense

Users can manually add expenses from the Expense page.

Implemented fields:

- Type
- Category
- Item
- Price
- Date

The Type and Category options are loaded from the configured expense types. When the user changes the type, the category is reset and categories are filtered by the selected type.

Relevant files:

- `frontend/src/pages/Expense.tsx`
- `frontend/src/components/Expense/ExpenseForm.tsx`
- `frontend/src/ReduxToolkit/slices/expenseSlice.ts`
- `backend/controllers/expenseController.js`

### Expense List

Expenses are displayed in a responsive table.

Implemented table columns:

- Serial number
- Date
- Merchant
- Type
- Category
- Item
- Review status
- Price
- Payback
- Actions

Implemented list features:

- Fetch expenses for the logged-in user
- Search across merchant, VPA, type, category, item, price, and review label
- Sort by newest, oldest, amount high/low, merchant, category, or review priority
- Pagination
- Loading states

Relevant files:

- `frontend/src/components/Expense/ExpenseTable.tsx`
- `frontend/src/ReduxToolkit/slices/expenseSlice.ts`

### Edit Expense

Users can edit existing expense records.

Editable fields include:

- Type
- Category
- Item
- Price
- Payback status
- Payback amount

When a user changes an expense type or category, the backend marks the classification as user-confirmed and can create/update a merchant learning rule for future automatic classification.

Relevant files:

- `frontend/src/components/Expense/ExpenseTable.tsx`
- `backend/controllers/expenseController.js`
- `backend/models/merchantRuleModel.js`

### Delete Expense

Users can delete expenses from the expense table. The Redux state is updated after a successful backend delete.

Relevant files:

- `frontend/src/components/Expense/ExpenseTable.tsx`
- `frontend/src/ReduxToolkit/slices/expenseSlice.ts`
- `backend/controllers/expenseController.js`

## Expense Type and Category Configuration

Expense types act as top-level classifications, and each type contains one or more categories.

### Add Expense Type

Users can create a new expense type and add categories by typing a category and pressing Enter.

Relevant files:

- `frontend/src/pages/ExpenseType.tsx`
- `frontend/src/components/ExpenseType/ExpenseTypeForm.tsx`
- `frontend/src/ReduxToolkit/slices/expenseTypeSlice.ts`
- `backend/controllers/expenseTypeController.js`

### Edit Expense Type

Users can edit an existing expense type and its category list.

Implemented behavior:

- Existing categories are shown as chips.
- Categories can be removed from the form.
- Updated type/category data is sent to the backend.

Relevant files:

- `frontend/src/pages/ExpenseType.tsx`
- `frontend/src/components/ExpenseType/ExpenseTypeForm.tsx`
- `frontend/src/components/ExpenseType/ExpenseTypeTable.tsx`

### Delete Expense Type

Users can delete an expense type through a confirmation dialog.

Relevant files:

- `frontend/src/components/ExpenseType/ExpenseTypeTable.tsx`
- `backend/controllers/expenseTypeController.js`

### Inline Type/Category Creation During Expense Review

The expense edit dialog also supports adding a new type or category while reviewing an expense. This helps users classify imported or low-confidence transactions without leaving the expense table.

Relevant file:

- `frontend/src/components/Expense/ExpenseTable.tsx`

## Insights Dashboard

The Insights page is the main dashboard at `/`.

### Month Selection

Users can select a month with a month/year picker. Dashboard data is fetched for the selected month.

Relevant files:

- `frontend/src/pages/Insight.tsx`
- `frontend/src/ReduxToolkit/slices/insightSlice.ts`
- `backend/controllers/insightController.js`

### Summary Metrics

Implemented dashboard summary values include:

- Total expense
- Net savings
- Savings rate
- Month-over-month expense change
- Current balance value from balance data

The backend also calculates total income and income change, although the current UI only displays selected metrics.

### Budget Health

The backend calculates a budget health status:

- `Good` when spending is under control
- `Watch` when spending is close to monthly income
- `Risk` when spending is above monthly income

Relevant file:

- `backend/controllers/insightController.js`

### Charts and Visualizations

Implemented visualizations:

- Expense type pie chart
- Top categories bar chart
- Daily income/expense trend line chart
- Daily transaction details for selected trend dates

Charts are rendered with ECharts.

Relevant files:

- `frontend/src/pages/Insight.tsx`
- `backend/controllers/insightController.js`

### Generated Insights

The backend generates simple insight messages based on:

- Expense change compared with previous month
- Transactions needing review
- Top merchant concentration
- Medical category changes
- Highest spending category

Relevant file:

- `backend/controllers/insightController.js`

## Merchant Analysis

The Merchant Analysis component lets users inspect spending by merchant.

Implemented features:

- Current month and all-time tabs
- Merchant selector
- Month picker for current-month analysis
- Total amount
- Transaction count
- Average transaction value
- Monthly trend chart
- Category breakdown
- Transaction list for the selected merchant

Relevant files:

- `frontend/src/components/Insight/MerchantAnalysis.tsx`
- `frontend/src/ReduxToolkit/slices/insightSlice.ts`
- `backend/controllers/insightController.js`

## Gmail Integration

BudgetBuddy includes a Gmail read-only integration for importing HDFC transaction emails.

### Connect Gmail

Users can connect Gmail through Google OAuth with Gmail read-only scope.

Implemented flow:

- Frontend calls `startGmailConnect()`.
- Backend route `/auth/google/connect` starts the OAuth consent flow.
- Backend callback `/auth/google/connect/callback` stores encrypted access and refresh tokens.
- Gmail connection status is stored per user.

Relevant files:

- `frontend/src/configs/apiClient.ts`
- `backend/controllers/gmailService/gmailController.js`
- `backend/models/gmailConnectionModel.js`
- `backend/utils/tokenCrypto.js`

### Gmail Status

The backend exposes Gmail connection status through `/gmail/status`.

Returned status includes:

- Whether Gmail is connected
- Connected Google email
- Last synced timestamp
- Last error

### Transaction Import

The backend searches Gmail for HDFC transaction messages and parses UPI transaction details.

Implemented behavior:

- Filters HDFC sender domains.
- Allows specific transaction email subjects.
- Extracts email body content.
- Parses HDFC UPI transaction details.
- Classifies parsed transactions.
- Stores expenses or incomes depending on transaction type.
- Avoids duplicate expense imports using a unique index on `userId` and `gmailMessageId`.

Relevant files:

- `backend/controllers/gmailService/gmailController.js`
- `backend/utils/gmailHelpers.js`
- `backend/Agent/transactionType.js`
- `backend/models/expenseModel.js`
- `backend/models/incomeModel.js`

## Merchant Classification Learning

BudgetBuddy has classification learning support for merchant/VPA based rules.

Implemented behavior:

- Merchant rules can match by VPA, merchant, or pattern.
- Rules store type, category, confidence, source, and confirmation status.
- Updating an expense classification can create or update a user-specific merchant rule.
- Rule values are normalized before storage.
- Global seeded merchant rules are supported through a special `__global__` user id.

Relevant files:

- `backend/models/merchantRuleModel.js`
- `backend/controllers/expenseController.js`
- `backend/scripts/seedGlobalMerchantRules.js`
- `backend/Agent/transactionType.js`

## Income

### Backend Income CRUD

The backend supports income create, fetch, update, and delete operations.

Implemented endpoints:

- `GET /income/fetch`
- `POST /income/create`
- `PATCH /income/update/:incomeId`
- `DELETE /income/delete/:incomeId`

Relevant files:

- `backend/routes/incomeRoute.js`
- `backend/controllers/incomeController.js`
- `backend/models/incomeModel.js`
- `frontend/src/ReduxToolkit/slices/incomeSlice.ts`

### Frontend Income Page

The Income page currently contains a basic form UI with:

- Type
- Income amount
- Date

Current limitation: the form dispatches `fetchIncome` on submit instead of creating income, so the frontend income creation workflow appears incomplete.

Relevant file:

- `frontend/src/pages/Income.tsx`

## Balance Tracking

Expense and income models are connected to balance updates through a Mongoose plugin.

Implemented behavior:

- Expense schema uses `updateCurrentBalance` plugin.
- Insight dashboard can fetch current balance from the Balance collection.
- Balance endpoint is available at `/insight/balance`.

Relevant files:

- `backend/models/plugins/updateCurrentBalance.js`
- `backend/models/balanceModel.js`
- `backend/models/expenseModel.js`
- `backend/models/incomeModel.js`
- `backend/controllers/insightController.js`

## Backend API Summary

All routes below are protected unless noted otherwise.

### Auth and Gmail Routes

Public/auth flow routes:

- `GET /auth/google/login`
- `GET /auth/google/login/callback`
- `GET /auth/google/callback`

Protected auth/Gmail routes:

- `GET /auth/me`
- `GET /auth/google/connect`
- `GET /auth/google/connect/callback`
- `GET /gmail/status`
- `GET /gmail`
- `GET /gmail/sync-now`

### Expense Routes

- `GET /expense/fetch`
- `GET /expense/fetch-per-page`
- `POST /expense/create`
- `PATCH /expense/update/:expenseId`
- `DELETE /expense/delete/:expenseId`
- `GET /expense/filter`

### Expense Type Routes

- `GET /expenseType/fetch`
- `POST /expenseType/create`
- `PATCH /expenseType/update/:expenseTypeId`
- `DELETE /expenseType/delete/:expenseTypeId`

### Income Routes

- `GET /income/fetch`
- `POST /income/create`
- `PATCH /income/update/:incomeId`
- `DELETE /income/delete/:incomeId`

### Insight Routes

- `GET /insight/monthlyOverview`
- `GET /insight/balance`
- `GET /insight/dashboard`
- `GET /insight/merchant-analysis`

### Health Route

- `GET /health`

The health route checks MongoDB connection state and returns `up` or `down`.

## Data Models

Primary MongoDB models currently used:

- `User` - Google-authenticated user profile
- `Expense` - Manual and imported expense transactions
- `Income` - Income transactions
- `ExpenseType` - User-defined expense types and categories
- `Balance` - Current balance per user
- `GmailConnection` - Encrypted Gmail OAuth token state
- `MerchantRule` - Merchant/VPA classification rules

Relevant files:

- `backend/models/userModel.js`
- `backend/models/expenseModel.js`
- `backend/models/incomeModel.js`
- `backend/models/expenseTypeModel.js`
- `backend/models/balanceModel.js`
- `backend/models/gmailConnectionModel.js`
- `backend/models/merchantRuleModel.js`

## Validation and Error Handling

Implemented backend support:

- Request validators for expense, income, and expense type routes
- Central async error wrapper through `catchAsync`
- App-specific error class through `AppError`
- Global Express error handler
- 404 handling for unknown routes
- Process handlers for uncaught exceptions and unhandled promise rejections

Relevant files:

- `backend/middlewares/validators/validateExpense.js`
- `backend/middlewares/validators/validateIncome.js`
- `backend/middlewares/validators/validateExpenseType.js`
- `backend/controllers/errorController.js`
- `backend/utils/appError.js`
- `backend/utils/catchAsync.js`
- `backend/index.js`

## State Management

Redux Toolkit slices currently manage:

- Expenses
- Expense types
- Income
- Insights
- Alerts/snackbars

Relevant files:

- `frontend/src/ReduxToolkit/store.ts`
- `frontend/src/ReduxToolkit/slices/expenseSlice.ts`
- `frontend/src/ReduxToolkit/slices/expenseTypeSlice.ts`
- `frontend/src/ReduxToolkit/slices/incomeSlice.ts`
- `frontend/src/ReduxToolkit/slices/insightSlice.ts`
- `frontend/src/ReduxToolkit/slices/alertSlice.ts`

## Testing

Current test coverage includes an expense page/component test file.

Relevant file:

- `frontend/src/__tests__/Expense.test.tsx`

## Current Known Gaps

These are observed from the current implementation:

- Frontend Income form does not currently call the create income API.
- Signup route exists, but authentication is primarily Google login based.
- README mentions PostgreSQL, but the current implementation inspected here uses MongoDB/Mongoose.
- Some backend routes accept `userId` query/body values, but authenticated middleware overwrites them for protected app routes.
- Dashboard backend computes more summary values than the UI currently displays.

## Suggested Next Documentation Updates

As the project grows, this file should be updated when:

- New pages or protected routes are added.
- API contracts change.
- Gmail import behavior changes.
- Income frontend create/update/delete flow is completed.
- New tests are added.
- Deployment or environment variables change.

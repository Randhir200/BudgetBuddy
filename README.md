# Capital Care
Capital Care is a personal finance application for tracking income, expenses, and spending insights. It is built with React, Node.js, Express, and MongoDB.

## Features:

### Optional AI features
The authenticated `/ai` API provides monthly and yearly summaries, questions about aggregate spending, local anomaly checks and budget guidance, category suggestions for existing expenses, natural-language transaction classification and search, and receipt field extraction for user review. AI calls are on-demand, use the configured OpenAI model, cache generated responses in MongoDB, and enforce a per-user daily request cap. Deterministic anomaly and budget guidance do not call the model. Receipt details stay as a draft until the user reviews and explicitly saves them.

Configure the backend with the variables in [`backend/.env.example`](backend/.env.example). Keep `OPENAI_API_KEY` server-side and set `AI_FEATURES_ENABLED=false` to turn off model-backed features. `AI_MAX_DAILY_REQUESTS`, `AI_CACHE_HOURS`, `AI_MODEL`, `AI_MAX_OUTPUT_TOKENS`, and `AI_MAX_RECEIPT_BYTES` control usage and cost. Set `AI_CURRENCY` and `AI_CURRENCY_LOCALE` for AI answers, and matching `VITE_CURRENCY_CODE` and `VITE_CURRENCY_LOCALE` values in the frontend environment for app-wide currency formatting. Defaults are INR and `en-IN`.

### Responsive Design: 
A clean and intuitive interface created with HTML, CSS, and React, ensuring optimal usability on all devices.
### Real-time Data Management: 
Backend built with Node.js and Express, utilizing MongoDB for dynamic data handling and storage.
### Multi-database Support: 
PostgreSQL integration for managing relational data, offering a robust and scalable solution.
### Expense Tracking: 
Easily add, me edit, and categorize your expenses, with real-time updates and data visualization.

# Existing Architecture Analysis

## 1. System Overview

Smart Expense Tracker is built as a monolithic MERN application with a decoupled Single Page Application (SPA) frontend and a monolithic backend REST API.

```mermaid
graph TD
    User["Web / Mobile Browser"] --> Client["React 18 + Vite SPA (Port 5173 / 3000)"]
    Client --> API["Express.js Monolith (Port 5000)"]
    API --> Mongo[("Single MongoDB Database")]
    API --> Groq["Groq Cloud API (Llama 3)"]
    API --> Firebase["Firebase Auth Admin"]
    API --> OCR["Tesseract.js OCR (In-Process)"]
```

The application provides personal finance management: tracking expenses and income, managing category budgets, monitoring savings goals, generating visualizations, processing receipt images via OCR, transcribing voice commands, and offering an AI conversational assistant.

---

## 2. Source Code Organization

### Frontend (`client/`)
- Build system: Vite 5 with React 18, Tailwind CSS, Lucide icons, and Recharts.
- Entry point: `src/main.jsx` and `src/App.jsx`.
- State management: React Context API (`AuthContext`, `ExpenseContext`, `IncomeContext`, `CategoryContext`, `ThemeContext`).
- API communication layer: Centralized Axios instance (`src/services/api.js`) configuring base URL `http://localhost:5000/api`, request caching (30s in-memory), offline request queueing via LocalStorage, request deduplication, and Bearer token injection.
- Endpoints reference: `src/config/apiEndpoints.js` exporting constants for all 17 endpoint modules.
- UI components: 94 component files in `src/components/` and 3 full pages (`Dashboard.jsx`, `Login.jsx`, `Register.jsx`).

### Backend (`server/`)
- Runtime: Node.js (ES Modules, `"type": "module"`), Express 4.18.
- Entry point: `src/server.js`.
- Configuration: `src/config/env.js` (dotenv) and `src/config/database.js` (Mongoose 8 connection pooling).
- Routing layer: 16 route files in `src/routes/` mounted under `/api/*`.
- Business logic: Split between controllers (`src/controllers/`), utility modules (`src/utils/`), and routes.
- Data layer: 8 Mongoose models in `src/models/` pointing to a single MongoDB database.

---

## 3. Monolithic Component Inventory

| Component | Files | Primary Responsibility |
|---|---|---|
| Core Server | `src/server.js`, `src/config/*` | Middleware initialization, database lifecycle, route mounting, graceful shutdown |
| Authentication | `routes/auth.js`, `controllers/authController.js`, `services/authService.js` | Local password auth, JWT creation/verification, Firebase user sync, account linking |
| User Profile & Security | `routes/users.js`, `routes/biometric.js` | Profile stats, password change, preferences, WebAuthn biometric credentials |
| Expense Management | `routes/expenses.js`, `controllers/expenseController.js` | Expense CRUD, category filtering, text search, date filtering, pagination |
| Income Management | `routes/income.js`, `controllers/incomeController.js` | Income CRUD, income source aggregation, monthly summaries |
| Budget Management | `routes/budgets.js`, `controllers/budgetController.js`, `routes/budgetRecommendations.js` | Category limits, spending vs limit comparisons, automated budget recommendations |
| Savings Goals | `routes/goals.js`, `controllers/goalController.js` | Target tracking, daily contribution calculations, deadline tracking |
| Analytics & Reporting | `routes/analytics.js`, `controllers/analyticsController.js`, `routes/reports.js`, `routes/export.js` | Cross-collection metric aggregations, calendar heatmap, pattern detection, PDF/CSV generation |
| AI Assistant | `routes/ai.js`, `src/utils/aiService.js`, `src/utils/nlp.js` | Conversation history, rule-based fallback, Groq Llama 3 prompt generation with full financial dump |
| Receipt OCR | `routes/receipts.js`, `src/utils/ocr.js` | Multipart image upload, in-process Tesseract.js image recognition, regex merchant/amount parsing |
| Gamification | `routes/achievements.js`, `controllers/achievementController.js`, `src/utils/achievements.js` | Milestone detection, badge awarding, streak tracking |
| Voice Parsing | `routes/voice.js`, `src/utils/voiceParser.js` | Text transcript parsing, amount/category extraction, direct expense creation |
| Saved Filters | `routes/filters.js` | Persistent user queries for expense filtering |

---

## 4. Architectural Bottlenecks and Coupling Issues

### 1. In-Process OCR Monopolization
`routes/receipts.js` imports `tesseract.js` directly. When an image upload occurs, Tesseract runs WebAssembly or multi-threaded worker routines inside the same operating system environment hosting the API server. Heavy receipt uploads cause CPU spikes up to 100%, degrading latency for standard API calls like `GET /api/expenses` or `GET /api/auth/me`.

### 2. Massive Cross-Collection Aggregations on Dashboard Load
`controllers/analyticsController.js` executes 11 concurrent MongoDB operations via `Promise.all` on every `/api/analytics/dashboard` call:
- Full table aggregation over `Expense`
- Full table aggregation over `Income`
- Current month aggregation over `Expense`
- Current month aggregation over `Income`
- Distinct categories query over `Expense`
- 7-day count queries over `Expense` and `Income`
- Count queries over `Budget`, `Goal`, `Achievement`
- Category grouping pipeline over `Expense`

Without Redis caching or pre-aggregated read models, loading the dashboard places immediate stress on MongoDB CPU and memory as transaction history grows.

### 3. Tight Database-Level Coupling
Multiple features violate domain boundaries by reading directly across unrelated collections:
- `controllers/budgetController.js` executes an aggregation over `Expense` to calculate budget spending.
- `routes/users.js` (`/profile/stats`) queries `Expense`, `Budget`, and `Goal`.
- `routes/ai.js` queries `Expense`, `Income`, `Budget`, and `Goal` in one batch to inject raw JSON into the Groq prompt.
- `utils/achievements.js` queries `Expense`, `Budget`, and `Goal` on every expense creation.
- `routes/export.js` and `routes/reports.js` query all user data across `Expense`, `Income`, `Budget`, and `Goal` into Node.js heap memory to build CSV and PDF files.

### 4. Synchronous Side Effects
When a user creates an expense in `controllers/expenseController.js`:
```javascript
const expense = await Expense.create({ ... });
checkAndAwardAchievements(req.userId).catch(() => {});
res.status(201).json(expense);
```
Although handled via an un-awaited promise, the achievement check executes inside the Node event loop of the same server instance. Under thousands of concurrent writes, background achievement calculations contend with incoming HTTP traffic for database connections and event loop ticks.

### 5. Single Point of Failure (SPOF)
Because all 71 endpoints live in one Node process connecting to one MongoDB URI, an uncaught error in PDF generation, an out-of-memory crash from OCR, or an unhandled timeout in Groq AI brings down authentication, transaction recording, and dashboard access for every user.

---

## 5. Technology Stack Summary

- **Frontend:** React 18.2.0, Vite 5.1.0, Tailwind CSS 3.4.1, Lucide React, Recharts 2.10.3, Framer Motion, Axios 1.6.2.
- **Backend:** Node.js >= 16, Express 4.18.2, Mongoose 8.0.3, jsonwebtoken 9.0.2, bcryptjs 2.4.3, Multer 1.4.5, Tesseract.js 5.0.4, PDFKit 0.13.0, json2csv 6.0.0.
- **Third-Party Services:** Groq Cloud API (`llama3-8b-8192`), Firebase Admin SDK (`firebase-admin` 13.6.0), MongoDB Atlas.
- **Authentication:** Dual mode: local JWT (stored in client `localStorage` with Bearer auth) and Firebase Authentication token synchronization.


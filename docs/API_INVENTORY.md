# Complete API Inventory & Microservice Mapping

This document catalogs all 71 API endpoints from the original monolithic application and maps each endpoint to its target microservice.

---

## 1. Summary of Endpoints

| Domain | Monolithic Route File | Endpoint Count | Target Microservice |
|---|---|---|---|
| Health | `routes/health.js`, `server.js` | 2 | API Gateway / All Services |
| Authentication | `routes/auth.js` | 5 | Auth Service |
| Users | `routes/users.js` | 7 | User Service |
| Biometric | `routes/biometric.js` | 4 | Auth Service |
| Expenses | `routes/expenses.js` | 10 | Expense Service |
| Income | `routes/income.js` | 6 | Income Service |
| Budgets | `routes/budgets.js` | 3 | Budget Service |
| Budget Recommendations | `routes/budgetRecommendations.js` | 1 | Budget Service |
| Goals | `routes/goals.js` | 5 | Financial Goals Service |
| Analytics | `routes/analytics.js` | 5 | Analytics Service |
| AI Assistant | `routes/ai.js` | 6 | AI Assistant Service |
| Achievements | `routes/achievements.js` | 1 | Achievement Service |
| Receipts / OCR | `routes/receipts.js` | 2 | Receipt/OCR Service |
| Voice Parsing | `routes/voice.js` | 2 | Expense Service / AI Service |
| Saved Filters | `routes/filters.js` | 6 | Expense Service |
| Reports & Export | `routes/reports.js`, `routes/export.js` | 6 | Analytics Service |
| **Total** | | **71** | |

---

## 2. Detailed Endpoint Catalog

### 2.1 Health Check Endpoints
Target Service: **API Gateway & Individual Services**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/health` | No | None | `200`: `{ status, timestamp, uptime, mongodb }` | API Gateway / Root |
| GET | `/api/health` | No | None | `200`: `{ status, timestamp, uptime, mongodb }` | API Gateway |
| GET | `/api/health/ping`| No | None | `200`: `{ status: 'ok', timestamp }` | API Gateway |

---

### 2.2 Authentication Endpoints
Target Service: **Auth Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | No | `{ email, password, fullName }` | `201`: `{ success: true, message, data: { token, user } }` | Auth Service |
| POST | `/api/auth/login` | No | `{ email, password }` | `200`: `{ success: true, message, data: { token, user } }` | Auth Service |
| GET | `/api/auth/me` | Yes | Bearer Token in header | `200`: `{ success: true, data: { user } }` | Auth Service |
| POST | `/api/auth/firebase-sync` | No | `{ uid, email, fullName, picture }` | `200`/`201`: `{ success: true, message, data: { token, user } }` | Auth Service |
| POST | `/api/auth/link-firebase` | Yes | `{ firebaseUid }` | `200`: `{ success: true, message, data: { user } }` | Auth Service |

---

### 2.3 User Profile & Biometric Endpoints
Target Services: **User Service** & **Auth Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/users/profile/stats` | Yes | Bearer Token | `200`: `{ expenses: N, budgets: N, goals: N }` | User Service |
| PUT | `/api/users/profile` | Yes | `{ fullName, email, picture }` | `200`: `{ success: true, message, data: { user } }` | User Service |
| GET | `/api/users/preferences` | Yes | Bearer Token | `200`: `{ colorScheme }` | User Service |
| PATCH | `/api/users/preferences` | Yes | `{ colorScheme }` | `200`: `{ success: true, preferences }` | User Service |
| PUT | `/api/users/change-password` | Yes | `{ currentPassword, newPassword }` | `200`: `{ success: true, message }` | Auth Service |
| GET | `/api/users/sessions` | Yes | Bearer Token | `200`: `{ sessions: [...] }` | Auth Service |
| DELETE | `/api/users/sessions/:id` | Yes | Route param `:id` | `200`: `{ success: true, message }` | Auth Service |
| POST | `/api/biometric/register` | Yes | `{ credentialId, publicKey, counter }` | `200`: `{ message, credentialId }` | Auth Service |
| POST | `/api/biometric/authenticate` | No | `{ email, credentialId, signature, authenticatorData, clientDataJSON }` | `200`: `{ message, token, user }` | Auth Service |
| GET | `/api/biometric/credentials` | Yes | Bearer Token | `200`: `{ credentials: [...] }` | Auth Service |
| DELETE | `/api/biometric/credentials/:id` | Yes | Route param `:id` | `200`: `{ message }` | Auth Service |

---

### 2.4 Expense Management Endpoints
Target Service: **Expense Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/expenses` | Yes | Query: `page, limit, startDate, endDate, category` | `200`: `{ data: [...], pagination: { total, page, limit, totalPages } }` | Expense Service |
| POST | `/api/expenses` | Yes | `{ date, category, amount, description, isRecurring, paymentMode, tags }` | `201`: Expense document | Expense Service |
| DELETE | `/api/expenses` | Yes | Bearer Token | `200`: `{ message, deletedCount }` | Expense Service |
| GET | `/api/expenses/filter` | Yes | Query: `startDate, endDate, category, minAmount, maxAmount` | `200`: Array of Expense objects | Expense Service |
| GET | `/api/expenses/categories` | Yes | Bearer Token | `200`: Array of string category names | Expense Service |
| GET | `/api/expenses/summary` | Yes | Query: `startDate, endDate` | `200`: `{ total, count, average }` | Expense Service |
| GET | `/api/expenses/recent/:limit` | Yes | Route param `:limit` | `200`: Array of Expense objects | Expense Service |
| POST | `/api/expenses/search` | Yes | `{ query, startDate, endDate }` | `200`: Array of Expense objects | Expense Service |
| PUT | `/api/expenses/:id` | Yes | Route param `:id`, update body | `200`: Updated Expense document | Expense Service |
| DELETE | `/api/expenses/:id` | Yes | Route param `:id` | `200`: `{ message: 'Expense deleted successfully' }` | Expense Service |
| POST | `/api/voice/parse` | Yes | `{ transcript }` | `200`: `{ success, data: { amount, category, description, date }, message }` | Expense Service |
| POST | `/api/voice/expense` | Yes | `{ transcript, date }` | `201`: Created Expense document | Expense Service |
| GET | `/api/filters` | Yes | Bearer Token | `200`: Array of SavedFilter documents | Expense Service |
| POST | `/api/filters` | Yes | `{ name, filters, isDefault }` | `201`: Created SavedFilter document | Expense Service |
| POST | `/api/filters/search` | Yes | `{ dateRange, amountRange, categories, paymentModes, tags, searchText, page, limit }` | `200`: `{ expenses: [...], total, page, totalPages }` | Expense Service |
| GET | `/api/filters/quick/:preset` | Yes | Route param `:preset` (`today`, `last7days`, etc.) | `200`: Filtered expenses array | Expense Service |
| PUT | `/api/filters/:id` | Yes | Route param `:id`, update body | `200`: Updated SavedFilter document | Expense Service |
| DELETE | `/api/filters/:id` | Yes | Route param `:id` | `200`: `{ message: 'Filter deleted successfully' }` | Expense Service |

---

### 2.5 Income Management Endpoints
Target Service: **Income Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/income` | Yes | Query: `page, limit, startDate, endDate, source` | `200`: `{ data: [...], pagination: { total, page, limit, totalPages } }` | Income Service |
| POST | `/api/income` | Yes | `{ date, source, amount, description, isRecurring }` | `201`: Income document | Income Service |
| GET | `/api/income/sources` | Yes | Bearer Token | `200`: Array of string source names | Income Service |
| GET | `/api/income/summary` | Yes | Query: `startDate, endDate` | `200`: `{ total, count, average }` | Income Service |
| PUT | `/api/income/:id` | Yes | Route param `:id`, update body | `200`: Updated Income document | Income Service |
| DELETE | `/api/income/:id` | Yes | Route param `:id` | `200`: `{ message: 'Income deleted successfully' }` | Income Service |

---

### 2.6 Budget Management Endpoints
Target Service: **Budget Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/budgets` | Yes | Bearer Token | `200`: `{ budgets: [{ _id, category, budget, spent, remaining, percentage, status }] }` | Budget Service |
| POST | `/api/budgets` | Yes | `{ category, monthlyBudget }` | `200`: Budget document | Budget Service |
| DELETE | `/api/budgets/:category` | Yes | Route param `:category` | `200`: `{ message: 'Budget deleted successfully' }` | Budget Service |
| GET | `/api/budget-recommendations`| Yes | Bearer Token | `200`: `{ hasData, message, recommendations: [...] }` | Budget Service |

---

### 2.7 Financial Goals Endpoints
Target Service: **Financial Goals Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/goals` | Yes | Bearer Token | `200`: `{ goals: [{ id, name, target, current, percentage, daysLeft, neededPerDay, deadline }] }` | Financial Goals Service |
| POST | `/api/goals` | Yes | `{ name, targetAmount, currentAmount, deadline }` | `201`: Goal document | Financial Goals Service |
| GET | `/api/goals/stats` | Yes | Bearer Token | `200`: `{ totalGoals, completedGoals, inProgressGoals, totalTarget, totalSaved, overallProgress }` | Financial Goals Service |
| PUT | `/api/goals/:id` | Yes | Route param `:id`, `{ name, targetAmount, currentAmount, deadline }` | `200`: Updated Goal document | Financial Goals Service |
| DELETE | `/api/goals/:id` | Yes | Route param `:id` | `200`: `{ message: 'Goal deleted successfully' }` | Financial Goals Service |

---

### 2.8 Analytics & Reporting Endpoints
Target Service: **Analytics Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/analytics/dashboard` | Yes | Bearer Token | `200`: Complete dashboard analytics payload | Analytics Service |
| GET | `/api/analytics/heatmap` | Yes | Query: `year, month` | `200`: Daily spending array | Analytics Service |
| GET | `/api/analytics/patterns` | Yes | Bearer Token | `200`: `{ patterns: [...] }` | Analytics Service |
| GET | `/api/analytics/predictions`| Yes | Query: `months` | `200`: `{ predictions: [...] }` | Analytics Service |
| GET | `/api/analytics/score` | Yes | Bearer Token | `200`: `{ score, rating, color, maxScore }` | Analytics Service |
| GET | `/api/reports/pdf` | Yes | Query: `startDate, endDate` | `200`: PDF stream (`application/pdf`) | Analytics Service |
| GET | `/api/export/expenses` | Yes | Query: `format, startDate, endDate` | `200`: CSV or JSON payload | Analytics Service |
| GET | `/api/export/income` | Yes | Query: `format, startDate, endDate` | `200`: CSV or JSON payload | Analytics Service |
| GET | `/api/export/all` | Yes | Bearer Token | `200`: Full financial JSON snapshot | Analytics Service |
| GET | `/api/export/all-csv` | Yes | Bearer Token | `200`: Multi-section CSV file | Analytics Service |
| GET | `/api/export/comprehensive-pdf` | Yes | Bearer Token | `200`: Comprehensive PDF stream | Analytics Service |

---

### 2.9 AI Assistant Endpoints
Target Service: **AI Assistant Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| POST | `/api/ai/chat` | Yes | `{ message, conversationId }` | `200`: `{ response, conversationId, apiUsed, followUpQuestions, suggestedActions }` | AI Assistant Service |
| GET | `/api/ai/suggestions` | Yes | Query: `type` (`general`, `budget`, `forecast`) | `200`: `{ suggestions: [...] }` | AI Assistant Service |
| GET | `/api/ai/conversations` | Yes | Bearer Token | `200`: Array of user conversations | AI Assistant Service |
| POST | `/api/ai/conversations/new` | Yes | Optional `{ initialMessage }` | `201`: New ChatHistory document | AI Assistant Service |
| GET | `/api/ai/conversations/:id` | Yes | Route param `:id` | `200`: Conversation with message history | AI Assistant Service |
| DELETE | `/api/ai/conversations/:id` | Yes | Route param `:id` | `200`: `{ message: 'Conversation deleted successfully' }` | AI Assistant Service |

---

### 2.10 Achievements Endpoints
Target Service: **Achievement Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| GET | `/api/achievements` | Yes | Bearer Token | `200`: `{ earned: [...], new: [...] }` | Achievement Service |

---

### 2.11 Receipt OCR Endpoints
Target Service: **Receipt/OCR Service**

| Method | Endpoint | Auth | Request Parameters / Body | Response Status & Contract | Target Service |
|---|---|---|---|---|---|
| POST | `/api/receipts/scan` | Yes | Multipart form-data: `receipt` file, `categoryHint` | `200`: `{ success: true, extractedText, parsedData }` | Receipt/OCR Service |
| POST | `/api/receipts/scan-base64` | Yes | JSON: `{ imageBase64, categoryHint }` | `200`: `{ success: true, extractedText, parsedData }` | Receipt/OCR Service |


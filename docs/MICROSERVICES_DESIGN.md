# Microservices Design Specification

## 1. Service Breakdown and Port Allocations

| Service Name | Port | Database | Primary Responsibility |
|---|---|---|---|
| **API Gateway** | 5000 | Redis | Entry point, JWT inspection, rate limiting, routing |
| **Auth Service** | 5001 | `set_auth` | Registration, login, Firebase sync, WebAuthn biometrics |
| **User Service** | 5002 | `set_users` | User profiles, color preferences, profile metrics |
| **Expense Service** | 5003 | `set_expenses` | Expense CRUD, category filtering, search, voice expense input |
| **Income Service** | 5004 | `set_income` | Income tracking, income sources, monthly income totals |
| **Budget Service** | 5005 | `set_budgets` | Budget limits, monthly overspending alerts, budget suggestions |
| **Goals Service** | 5006 | `set_goals` | Savings goals, milestone tracking, deadline calculations |
| **Analytics Service** | 5007 | `set_analytics` | Dashboard metrics, heatmaps, score rating, PDF/CSV reports |
| **AI Assistant Service** | 5008 | `set_ai` | Financial chatbot, Groq Llama 3 integration, NLP fallback |
| **Receipt / OCR Service** | 5009 | None (Stateless) | Tesseract.js image OCR, merchant and amount extraction |
| **Achievement Service** | 5010 | `set_achievements` | Milestone badges, tracking streaks, gamification |
| **Notification Service** | 5011 | `set_notifications` | In-app alerts for budgets, completed goals, and badges |

---

## 2. In-Depth Service Responsibilities

### 2.1 API Gateway
- **Technology:** Node.js, Express, `http-proxy-middleware`, Redis.
- **Routing:** Proxies requests by path prefix (`/api/auth`, `/api/expenses`, etc.).
- **Security:** Verifies JWT token and enriches headers with `x-user-id` and `x-user-email`.
- **Resilience:** Implements 30-second timeouts and returns `502 Bad Gateway` if downstream services fail.

### 2.2 Expense Service
- **Storage:** MongoDB collection `expenses` with compound indexes on `{ userId: 1, date: -1 }`.
- **Event Publishing:** Emits `expense.created`, `expense.updated`, and `expense.deleted` to RabbitMQ exchange `expense_tracker_events`.
- **Natural Language Parsing:** Includes local regex and keyword parsing for voice entries (`/api/voice/parse`).

### 2.3 Analytics Service
- **CQRS Read Model:** Maintains `user_dashboard_summaries` collection.
- **Cache-Aside Pattern:** Key `analytics:dashboard:<userId>` stored in Redis with 60-second TTL.
- **Cache Invalidation:** Subscribes to transaction events from RabbitMQ to invalidate stale cache entries immediately upon writes.


# Microservices Migration Plan

## 1. Executive Summary

This document defines the step-by-step migration of the Smart Expense Tracker application from a monolithic Express/MongoDB codebase into an independently deployable microservices architecture. 

The primary constraints are:
1. The original monolith in `smartexptrack` remains 100% untouched.
2. All new work happens inside `smart-expense-tracker-microservices`.
3. The React 18 + Vite frontend is preserved without visual, behavioral, or component-level changes.
4. All existing API contracts are maintained so the client can communicate seamlessly through the API Gateway.
5. All code is written in pure JavaScript and JSX (no TypeScript).

---

## 2. Strangler Fig Migration Strategy

We adopt the Strangler Fig pattern using an API Gateway as the central router. Requests are routed either to newly extracted services or handled by backward-compatible service adapters without the client ever knowing about the internal architectural changes.

```mermaid
flowchart TD
    Client["React Frontend (Port 5173 / 3000)"]
    Gateway["API Gateway (Port 5000)"]
    
    Client -->|/api/* requests| Gateway

    subgraph Independent Microservices
        Auth["Auth Service (:5001)"]
        User["User Service (:5002)"]
        Expense["Expense Service (:5003)"]
        Income["Income Service (:5004)"]
        Budget["Budget Service (:5005)"]
        Goals["Financial Goals Service (:5006)"]
        Analytics["Analytics Service (:5007)"]
        AI["AI Assistant Service (:5008)"]
        Receipt["Receipt/OCR Service (:5009)"]
        Achieve["Achievement Service (:5010)"]
        Notif["Notification Service (:5011)"]
    end

    Gateway -->|/api/auth, /api/biometric| Auth
    Gateway -->|/api/users| User
    Gateway -->|/api/expenses, /api/filters, /api/voice| Expense
    Gateway -->|/api/income| Income
    Gateway -->|/api/budgets, /api/budget-recommendations| Budget
    Gateway -->|/api/goals| Goals
    Gateway -->|/api/analytics, /api/reports, /api/export| Analytics
    Gateway -->|/api/ai| AI
    Gateway -->|/api/receipts| Receipt
    Gateway -->|/api/achievements| Achieve
```

---

## 3. Detailed Phase Breakdown

### Phase 1: Complete Project Analysis (Completed)
- Inspect existing codebase, client directories, server directories, models, routes, controllers, and services.
- Document monolithic architecture, API inventory (71 endpoints), database separation, migration roadmap, and scalability targets.

### Phase 2: Project Setup & Shared Foundations
- Initialize `smart-expense-tracker-microservices` root configuration.
- Set up `shared/` library:
  - Common authentication verification middleware
  - Standard error handling and custom error classes
  - Structured logging with correlation IDs (`x-request-id`)
  - Event contract schemas and RabbitMQ publisher/consumer clients
  - Security utilities (input sanitization, regex escaping)

### Phase 3: Frontend Integration
- Copy the React client into `smart-expense-tracker-microservices/frontend`.
- Keep all 94 components, 5 contexts, 3 pages, styling, Tailwind config, and Vite settings completely identical.
- Ensure `src/services/api.js` points to `http://localhost:5000/api` (the API Gateway).

### Phase 4: API Gateway Implementation
- Build the Node.js / Express API Gateway listening on Port 5000.
- Responsibilities:
  - Reverse proxy request forwarding using `http-proxy-middleware` or native HTTP dispatcher
  - Global CORS policies matching frontend origin requirements
  - Global rate limiting backed by Redis
  - JWT token verification and user header enrichment (`x-user-id`, `x-user-email`)
  - Centralized request correlation ID tagging
  - Unified health aggregation endpoint (`/health`, `/api/health`)

### Phase 5: Auth & User Services
- **Auth Service (Port 5001):**
  - Extract `/api/auth/*` (register, login, me, firebase-sync, link-firebase)
  - Extract `/api/biometric/*` (register, authenticate, credentials)
  - Extract `/api/users/change-password` and session revocation
  - Implement secure refresh token rotation stored in Redis
- **User Service (Port 5002):**
  - Extract `/api/users/profile`, `/api/users/preferences`
  - Extract `/api/users/profile/stats` using asynchronous cache and internal service endpoints

### Phase 6: Core Transactional Services (Expense, Income, Budget)
- **Expense Service (Port 5003):**
  - Extract `/api/expenses/*`, `/api/filters/*`, `/api/voice/*`
  - Emit `ExpenseCreated`, `ExpenseUpdated`, `ExpenseDeleted` events to RabbitMQ
  - Manage `set_expenses` database
- **Income Service (Port 5004):**
  - Extract `/api/income/*`
  - Emit `IncomeCreated`, `IncomeUpdated`, `IncomeDeleted` events to RabbitMQ
  - Manage `set_income` database
- **Budget Service (Port 5005):**
  - Extract `/api/budgets/*` and `/api/budget-recommendations`
  - Subscribe to `ExpenseCreated` and `ExpenseDeleted` to maintain local `monthly_category_spending`
  - Emit `BudgetExceeded` when a transaction pushes spending over the limit

### Phase 7: Goals & Achievement Services
- **Financial Goals Service (Port 5006):**
  - Extract `/api/goals/*`
  - Emit `GoalCompleted` when current amount reaches target amount
- **Achievement Service (Port 5010):**
  - Extract `/api/achievements`
  - Subscribe to `ExpenseCreated`, `BudgetExceeded`, and `GoalCompleted` to calculate badges asynchronously
  - Award badges and emit `AchievementUnlocked`

### Phase 8: Analytics & Reporting Service
- **Analytics Service (Port 5007):**
  - Extract `/api/analytics/*`, `/api/reports/*`, `/api/export/*`
  - Implement CQRS materialized views updated by transaction events
  - Implement Redis caching for `/dashboard`, `/heatmap`, `/score`, `/patterns`
  - Offload heavy PDF and CSV generation without blocking transactional APIs

### Phase 9: AI Assistant & OCR Services
- **AI Assistant Service (Port 5008):**
  - Extract `/api/ai/*`
  - Implement circuit breakers and timeout protection (3-second timeout with fallback to rule-based parser)
  - Connect to Groq Cloud API using user context fetched via internal REST APIs
- **Receipt / OCR Service (Port 5009):**
  - Extract `/api/receipts/scan` and `/api/receipts/scan-base64`
  - Worker thread isolation for Tesseract.js so OCR never blocks the event loop
  - Queue-based asynchronous worker option for high-volume receipt parsing

### Phase 10: Notification Service
- **Notification Service (Port 5011):**
  - Subscribe to `BudgetExceeded`, `GoalCompleted`, `AchievementUnlocked`
  - Manage in-app notifications and prepare email / push webhook triggers

### Phase 11: Local Containerization & Orchestration
- Create lightweight multi-stage Dockerfiles for each microservice and the API Gateway.
- Build `docker-compose.yml`, `docker-compose.dev.yml`, and `docker-compose.prod.yml`.
- Include Redis, RabbitMQ, MongoDB instances, Prometheus, and Grafana in the local topology.

### Phase 12: Production Cloud Infrastructure & Kubernetes
- Terraform configs for AWS EKS, VPC, subnets, ECR repositories, and security groups.
- Kubernetes manifests and Helm charts: Deployments, Services, ConfigMaps, Secrets, Ingress, HPA, PDB.
- Prometheus and Grafana monitoring dashboards with SLI/SLO alerts.

### Phase 13: CI/CD & GitOps
- GitHub Actions workflows for automated linting, unit tests, integration tests, Docker image building, and ECR pushing.
- ArgoCD application definitions for declarative GitOps continuous delivery.

### Phase 14: Verification, Load Testing & Capacity Planning
- Comprehensive test suite: unit, integration, API contract, and end-to-end tests.
- k6 load testing scenarios: 1,000, 5,000, 10,000 concurrent virtual users and 1,000,000 requests.
- Document measured latencies, p95/p99, throughput, and capacity benchmarks.

---

## 4. Verification & Validation Checklist

For every phase:
- [ ] Service starts independently without errors.
- [ ] Service passes automated unit and integration tests.
- [ ] API Gateway forwards routes to the service with exact payload and header parity.
- [ ] Frontend React components render data without console errors or broken state.
- [ ] Database logical ownership is maintained with zero cross-database queries.
- [ ] Redis caching correctly invalidates upon write operations.
- [ ] Message broker correctly acknowledges and routes published events.


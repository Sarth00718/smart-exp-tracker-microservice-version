# Smart Expense Tracker Microservices — Interview Preparation Guide

## 1. Elevator Pitch

**30-Second Version:**
> "I built **Smart Expense Tracker Microservices**, an event-driven personal finance platform. It decomposes a monolithic app into 11 independent Node.js microservices behind a centralized API Gateway, with a React 18 + Vite frontend. Services use MongoDB for persistence, Redis for caching, and RabbitMQ for asynchronous event streaming, and the whole stack is containerized with Docker and ready for Kubernetes/AWS EKS deployment with Prometheus and Grafana monitoring."

**2-Minute Version:**
> "The goal was to take a full-featured personal finance tracker and architect it for independent scaling and fault isolation. All traffic from the React frontend enters through an API Gateway on port 5000, which handles rate limiting, JWT verification, and request proxying. Behind it are 11 domain-specific microservices—covering Auth, Users, Expenses, Income, Budgets, Goals, Analytics, an AI Assistant (Groq Llama 3), Receipt OCR (Tesseract.js), Achievements, and Notifications.
>
> Synchronous reads and writes go through the gateway to the owning service, while cross-service side effects—like updating budgets, recalculating analytics, awarding streak badges, or sending overspending alerts—happen asynchronously over RabbitMQ. For infrastructure, I set up Docker Compose for local parity, k6 scripts for load testing up to 1 million requests, and Terraform, Helm, and ArgoCD for AWS EKS deployment."

---

## 2. High-Level Architecture

```
React 18 + Vite Frontend (:5173 / :3000)
          │
          ▼
   API Gateway (:5000) ◄───► Redis Cache
          │
          ├──► Auth Service (:5001)
          ├──► User Service (:5002)
          ├──► Expense Service (:5003) ──────┐
          ├──► Income Service (:5004) ───────┤
          ├──► Budget Service (:5005) ───────┼──► RabbitMQ Broker
          ├──► Goals Service (:5006) ────────┤         │
          ├──► Receipt/OCR Service (:5009) ──┘         ├──► Budget Service
          ├──► Analytics Service (:5007) ◄─────────────┤
          ├──► AI Assistant Service (:5008)            ├──► Achievement Service
          ├──► Achievement Service (:5010) ◄───────────┤
          └──► Notification Service (:5011) ◄──────────┘
```

---

## 3. How a Request Works (Step-by-Step)

### A. Synchronous Request Flow (e.g., Adding an Expense)
1. **Client:** The React 18 + Vite SPA sends an HTTP request (with a JWT in the header) to `http://localhost:5000/api/...`.
2. **API Gateway (`:5000`):**
   - Applies **rate limiting** to protect downstream services.
   - Verifies the **JWT** (using shared auth middleware).
   - Checks **Redis** if the route is cacheable.
   - Proxies the request to the **Expense Service (`:5003`)**.
3. **Expense Service (`:5003`):**
   - Validates and persists the expense record to its logical database in **MongoDB**.
   - Publishes an event (e.g., expense created) to **RabbitMQ**.
   - Returns the HTTP response to the client via the API Gateway.

### B. Asynchronous Event Flow (Side Effects)
4. **RabbitMQ Broker:** Routes the published event to subscribed consumer services:
   - **Budget Service (`:5005`):** Checks if the category budget is exceeded and can trigger an overspending alert.
   - **Analytics Service (`:5007`):** Updates dashboard summaries, heatmaps, and reports.
   - **Achievement Service (`:5010`):** Evaluates milestone badges and streak gamification.
   - **Notification Service (`:5011`):** Delivers in-app alerts to the user.

---

## 4. Breakdown of the 11 Microservices

| Port | Service | Directory | Responsibility |
| :--- | :--- | :--- | :--- |
| `5001` | **Auth Service** | `services/auth-service/` | Authentication & WebAuthn biometrics |
| `5002` | **User Service** | `services/user-service/` | User profiles & preferences |
| `5003` | **Expense Service** | `services/expense-service/` | Expenses, filters & voice input |
| `5004` | **Income Service** | `services/income-service/` | Income records & sources |
| `5005` | **Budget Service** | `services/budget-service/` | Category budgets & overspending alerts |
| `5006` | **Goals Service** | `services/goals-service/` | Savings goals & deadlines |
| `5007` | **Analytics Service** | `services/analytics-service/` | Dashboard summaries, heatmaps & reports |
| `5008` | **AI Service** | `services/ai-service/` | Groq Llama 3 & NLP financial chatbot |
| `5009` | **Receipt/OCR Service** | `services/receipt-service/` | Tesseract.js OCR image recognition |
| `5010` | **Achievement Service** | `services/achievement-service/` | Milestone badges & streak gamification |
| `5011` | **Notification Service** | `services/notification-service/` | Event-driven in-app alerts |

**Shared Layer (`shared/`):** Contains shared auth middleware, logger, Redis client, and RabbitMQ helpers so services don't duplicate boilerplate.

---

## 5. Data, Caching & Messaging

- **MongoDB (Logical Database Ownership):** Each microservice owns its own logical data rather than sharing tables/collections directly across services. This prevents tight coupling at the database layer.
- **Redis:** Used by the API Gateway and services for caching frequently accessed data and supporting rate limiting.
- **RabbitMQ:** Decouples producers (Expense, Income, Budget, Goals, Receipt) from consumers (Budget, Analytics, Achievement, Notification). If the Notification Service is temporarily slow or down, adding an expense still succeeds immediately.

---

## 6. Observability, Testing & Deployment

- **Monitoring:**
  - **Prometheus (`:9090`):** Scrapes metrics from the services.
  - **Grafana (`:3001`):** Visualizes system health, latency, and throughput (`infrastructure/monitoring/`).
- **Testing (`tests/`):**
  - **Unit Tests:** `tests/unit/helpers.test.js`
  - **Integration Tests:** `tests/integration/api-gateway.test.js`
  - **Load Tests (k6):**
    - `tests/load/k6/1m-requests-scenario.js` (1,000,000 requests benchmark)
    - `tests/load/k6/spike-stress-test.js` (1,000 to 10,000 virtual users)
- **Local & Cloud Deployment:**
  - **Docker Compose:** `docker-compose.yml` (production-parity), `docker-compose.dev.yml` (volume mounts), `docker-compose.prod.yml` (resource limits).
  - **Kubernetes & AWS EKS:** Terraform (`infrastructure/terraform/`) provisions AWS EKS, VPC, and ECR. Helm (`infrastructure/helm/smart-expense-chart/`) and Kubernetes manifests (`infrastructure/kubernetes/`) manage Deployments, Services, Ingress, HPA, and PDB. ArgoCD (`infrastructure/argocd/`) handles GitOps.

---

## 7. Common Interview Questions & How to Answer

### Q1: Why did you split this into 11 microservices instead of keeping a monolith?
> "A personal finance app has very different workload profiles. Receipt OCR (Tesseract.js) and AI chat (Groq Llama 3) are CPU/I/O heavy compared to simple CRUD on expenses. Splitting them lets us scale heavy services independently (e.g., via Kubernetes HPA) and isolate failures—if the AI or OCR service crashes, users can still log expenses and view budgets."

### Q2: How do services stay in sync without distributed transactions?
> "We use eventual consistency via RabbitMQ. When an expense is created, the Expense Service commits to its own MongoDB database and emits an event. Downstream services like Budget, Analytics, Achievement, and Notification consume that event asynchronously. That avoids distributed locks and keeps user-facing write latency low."

### Q3: What happens at the API Gateway?
> "The API Gateway on port 5000 is the single entry point. It handles cross-cutting concerns—rate limiting, JWT authentication, and caching with Redis—so individual microservices don't have to re-implement edge security or expose themselves directly to the internet."

### Q4: How did you test performance and reliability?
> "We have unit and integration tests, plus k6 load-testing scripts in `tests/load/k6/`—including a 1-million-request scenario and a spike/stress test scaling from 1,000 to 10,000 virtual users—paired with Prometheus and Grafana to observe latency and error rates under load."

# Smart Expense Tracker Microservices

A production-grade, event-driven microservices transformation of the Smart Expense Tracker personal finance application.

---

## 1. Architecture Overview

The system decomposes the monolithic application into 11 independently deployable Node.js microservices coordinated by a centralized API Gateway, with Redis caching, RabbitMQ event streaming, and logical database ownership in MongoDB.

```mermaid
flowchart TD
    Client["React 18 + Vite Frontend"] --> Gateway["API Gateway (:5000)"]
    Gateway --> Redis[("Redis Cache")]
    
    subgraph Microservices
        Auth["Auth Service (:5001)"]
        User["User Service (:5002)"]
        Expense["Expense Service (:5003)"]
        Income["Income Service (:5004)"]
        Budget["Budget Service (:5005)"]
        Goals["Financial Goals Service (:5006)"]
        Analytics["Analytics Service (:5007)"]
        AI["AI Assistant Service (:5008)"]
        Receipt["Receipt/OCR Service (:5009)"]
        Achievement["Achievement Service (:5010)"]
        Notification["Notification Service (:5011)"]
    end

    Gateway --> Auth
    Gateway --> User
    Gateway --> Expense
    Gateway --> Income
    Gateway --> Budget
    Gateway --> Goals
    Gateway --> Analytics
    Gateway --> AI
    Gateway --> Receipt
    Gateway --> Achievement
    Gateway --> Notification

    Expense -->|Events| Broker["RabbitMQ Broker"]
    Income -->|Events| Broker
    Budget -->|Events| Broker
    Goals -->|Events| Broker
    Receipt -->|Events| Broker

    Broker --> Budget
    Broker --> Analytics
    Broker --> Achievement
    Broker --> Notification
```

---

## 2. Directory Structure

```
smart-expense-tracker-microservices/
├── frontend/                     # React 18 + Vite SPA (Preserved with 100% UI fidelity)
├── api-gateway/                  # Edge Gateway (Rate limiting, JWT verify, Proxy)
├── services/
│   ├── auth-service/             # Authentication & WebAuthn Biometrics (:5001)
│   ├── user-service/             # User Profiles & Preferences (:5002)
│   ├── expense-service/          # Expenses, Filters & Voice Input (:5003)
│   ├── income-service/           # Income Records & Sources (:5004)
│   ├── budget-service/           # Category Budgets & Overspending Alerts (:5005)
│   ├── goals-service/            # Savings Goals & Deadlines (:5006)
│   ├── analytics-service/        # Dashboard Summaries, Heatmaps & Reports (:5007)
│   ├── ai-service/               # Groq Llama 3 & NLP Financial Chatbot (:5008)
│   ├── receipt-service/          # Tesseract.js OCR Image Recognition (:5009)
│   ├── achievement-service/      # Milestone Badges & Streak Gamification (:5010)
│   └── notification-service/     # Event-Driven In-App Alerts (:5011)
├── shared/                       # Shared auth middleware, logger, Redis, RabbitMQ
├── infrastructure/
│   ├── docker/                   # Multi-stage Docker definitions
│   ├── kubernetes/               # Deployments, Services, Ingress, HPA, PDB
│   ├── helm/                     # Reusable Helm Chart (smart-expense-chart)
│   ├── terraform/                # AWS EKS, VPC, and ECR Infrastructure as Code
│   ├── argocd/                   # GitOps Declarative Application Manifests
│   └── monitoring/               # Prometheus & Grafana Configuration
├── tests/
│   ├── unit/                     # Unit test suites
│   ├── integration/              # Service contract tests
│   └── load/k6/                  # k6 scripts for 1M requests, spike & stress
├── docs/                         # In-depth architectural analysis and guides
├── docker-compose.yml            # Complete production-parity local topology
├── docker-compose.dev.yml        # Development mode with volume mounts
└── docker-compose.prod.yml       # Production resource limits
```

---

## 3. Quick Start: Local Docker Environment

### Step 1: Clone and Configure
```bash
cp .env.example .env
```

### Step 2: Launch the Complete Stack
Start MongoDB, Redis, RabbitMQ, API Gateway, all 11 microservices, Prometheus, and Grafana:
```bash
docker compose up -d --build
```

### Step 3: Verify Running Services
```bash
docker compose ps
```
All containers should report `healthy` or `running`.

### Step 4: Access Ports
- **API Gateway:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/health`
- **Frontend SPA:** `http://localhost:5173` or `http://localhost:3000`
- **RabbitMQ Management:** `http://localhost:15672` (guest / guest)
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3001` (admin / admin)

---

## 4. Running k6 Load Tests

Validate capacity against the 1,000,000 requests benchmark:

```bash
# 1 Million Requests Execution Scenario
k6 run -e GATEWAY_URL=http://localhost:5000/api tests/load/k6/1m-requests-scenario.js

# Stress and Spike Test (1,000 to 10,000 Virtual Users)
k6 run -e GATEWAY_URL=http://localhost:5000/api tests/load/k6/spike-stress-test.js
```

Benchmark measurements and latency percentiles are documented in [docs/LOAD_TEST_RESULTS.md](docs/LOAD_TEST_RESULTS.md).

---

## 5. Kubernetes & AWS EKS Deployment

1. **Provision Infrastructure with Terraform:**
   ```bash
   cd infrastructure/terraform
   terraform init && terraform apply
   ```

2. **Deploy via Helm:**
   ```bash
   helm upgrade --install smart-expense ./infrastructure/helm/smart-expense-chart -n smart-expense --create-namespace
   ```

Detailed cloud instructions are in [docs/AWS_EKS_DEPLOYMENT.md](docs/AWS_EKS_DEPLOYMENT.md).

---

## 6. Complete Documentation Index

- [Existing Architecture Analysis](docs/EXISTING_ARCHITECTURE.md)
- [API Inventory & Service Mapping](docs/API_INVENTORY.md)
- [Database Architecture & Logical Ownership](docs/DATABASE_ANALYSIS.md)
- [Microservices Migration Plan](docs/MIGRATION_PLAN.md)
- [Scalability Analysis](docs/SCALABILITY_ANALYSIS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Microservices Design Specification](docs/MICROSERVICES_DESIGN.md)
- [API Gateway Routing Guide](docs/API_GATEWAY.md)
- [Event-Driven Architecture](docs/EVENT_DRIVEN_ARCHITECTURE.md)
- [Docker & Local Containerization](docs/DOCKER_GUIDE.md)
- [Kubernetes Deployment Guide](docs/KUBERNETES_GUIDE.md)
- [AWS EKS Production Deployment](docs/AWS_EKS_DEPLOYMENT.md)
- [Terraform Infrastructure Guide](docs/TERRAFORM_GUIDE.md)
- [CI/CD & GitHub Actions](docs/GITHUB_ACTIONS_GUIDE.md)
- [ArgoCD GitOps Deployment](docs/ARG0CD_DEPLOYMENT.md)
- [Observability & Monitoring](docs/MONITORING_GUIDE.md)
- [Security & Compliance](docs/SECURITY_GUIDE.md)
- [Performance & k6 Load Testing](docs/LOAD_TEST_RESULTS.md)
- [Capacity Planning](docs/CAPACITY_PLANNING.md)
- [Migration & Cutover Runbook](docs/MIGRATION_GUIDE.md)


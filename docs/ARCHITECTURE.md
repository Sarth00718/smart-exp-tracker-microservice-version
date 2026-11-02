# Microservices System Architecture

## 1. High-Level Architecture Overview

Smart Expense Tracker Microservices decomposes the original MERN monolith into 11 independently deployable services orchestrated by an API Gateway, backed by logical database isolation in MongoDB Atlas, Redis caching, and RabbitMQ message queues.

```mermaid
flowchart TD
    Client["React 18 + Vite SPA"]
    Gateway["API Gateway (:5000)"]
    Redis[("Redis In-Memory Fabric")]
    Rabbit["RabbitMQ Message Broker"]

    Client -->|REST & JWT| Gateway
    Gateway --> Redis

    subgraph Core Services
        Auth["Auth Service (:5001)"]
        User["User Service (:5002)"]
        Exp["Expense Service (:5003)"]
        Inc["Income Service (:5004)"]
        Bud["Budget Service (:5005)"]
        Goal["Goals Service (:5006)"]
        Ana["Analytics Service (:5007)"]
        AI["AI Assistant (:5008)"]
        OCR["Receipt / OCR (:5009)"]
        Ach["Achievement (:5010)"]
        Notif["Notification (:5011)"]
    end

    Gateway --> Auth
    Gateway --> User
    Gateway --> Exp
    Gateway --> Inc
    Gateway --> Bud
    Gateway --> Goal
    Gateway --> Ana
    Gateway --> AI
    Gateway --> OCR
    Gateway --> Ach
    Gateway --> Notif

    Exp -->|publish events| Rabbit
    Inc -->|publish events| Rabbit
    Bud -->|publish events| Rabbit
    Goal -->|publish events| Rabbit
    OCR -->|publish events| Rabbit

    Rabbit -->|consume events| Bud
    Rabbit -->|consume events| Ana
    Rabbit -->|consume events| Ach
    Rabbit -->|consume events| Notif
```

---

## 2. Core Architectural Principles

1. **Independent Deployability:** Each microservice maintains its own codebase, `package.json`, Dockerfile, and Kubernetes deployment spec.
2. **Database-per-Service Logical Ownership:** No service accesses another service's MongoDB collections. Data sharing is conducted through synchronous REST APIs for point queries or asynchronous events for updates.
3. **CQRS & Read-Model Aggregation:** Heavy analytics queries are insulated from transaction tables by maintaining materialized summaries in `set_analytics` and caching them in Redis.
4. **Resilient Failure Isolation:** Out-of-memory errors in OCR processing or rate limits from external AI providers (Groq) are contained within their respective pods without disrupting core financial transactions.
5. **Exact Frontend API Parity:** The API Gateway translates and exposes all 71 original routes, allowing the existing React client to function without UI changes.


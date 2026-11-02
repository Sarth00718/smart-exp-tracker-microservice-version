# API Gateway Architecture & Routing Guide

## 1. Overview
The API Gateway sits at the edge of the microservices topology, accepting incoming client traffic on Port 5000 and distributing it across the 11 backend microservices.

```mermaid
flowchart LR
    Client["React Frontend"] -->|":5000"| Gateway["API Gateway"]
    Gateway -->|":5001"| Auth["Auth Service"]
    Gateway -->|":5002"| User["User Service"]
    Gateway -->|":5003"| Expense["Expense Service"]
    Gateway -->|":5004"| Income["Income Service"]
    Gateway -->|":5005"| Budget["Budget Service"]
    Gateway -->|":5006"| Goals["Goals Service"]
    Gateway -->|":5007"| Analytics["Analytics Service"]
    Gateway -->|":5008"| AI["AI Service"]
    Gateway -->|":5009"| OCR["Receipt Service"]
    Gateway -->|":5010"| Ach["Achievement Service"]
    Gateway -->|":5011"| Notif["Notification Service"]
```

## 2. Reverse Proxy Routing Table

| Frontend Path | Upstream Microservice URL | Route Handler |
|---|---|---|
| `/api/auth/*` | `http://auth-service:5001/auth/*` | Auth Controller |
| `/api/biometric/*` | `http://auth-service:5001/biometric/*` | Biometric Controller |
| `/api/users/*` | `http://user-service:5002/users/*` | User Controller |
| `/api/expenses/*` | `http://expense-service:5003/expenses/*` | Expense Controller |
| `/api/filters/*` | `http://expense-service:5003/filters/*` | Filter Controller |
| `/api/voice/*` | `http://expense-service:5003/voice/*` | Voice Controller |
| `/api/income/*` | `http://income-service:5004/income/*` | Income Controller |
| `/api/budgets/*` | `http://budget-service:5005/budgets/*` | Budget Controller |
| `/api/budget-recommendations` | `http://budget-service:5005/budget-recommendations` | Recommendations |
| `/api/goals/*` | `http://goals-service:5006/goals/*` | Goals Controller |
| `/api/analytics/*` | `http://analytics-service:5007/analytics/*` | Analytics Controller |
| `/api/reports/*` | `http://analytics-service:5007/reports/*` | Reports Controller |
| `/api/export/*` | `http://analytics-service:5007/export/*` | Export Controller |
| `/api/ai/*` | `http://ai-service:5008/ai/*` | AI Assistant Controller |
| `/api/receipts/*` | `http://receipt-service:5009/receipts/*` | Receipt Controller |
| `/api/achievements/*` | `http://achievement-service:5010/achievements/*` | Achievement Controller |
| `/api/notifications/*`| `http://notification-service:5011/notifications/*`| Notification Controller |

## 3. Rate Limiting Policy
- **Global Tier:** 1,000 requests per 15 minutes per IP.
- **Authentication Tier:** 30 requests per 15 minutes per IP on `/api/auth/*` and `/api/biometric/*`.
- **Heavy Compute Tier:** 20 requests per minute on `/api/ai/*` and `/api/receipts/*`.
- Storage: Redis store with automatic fallback to local memory if Redis is unreachable.


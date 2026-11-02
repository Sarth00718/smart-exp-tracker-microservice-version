# Event-Driven Architecture Guide

## 1. Overview
The microservices use RabbitMQ for asynchronous event distribution. When a transactional write happens in a primary service (such as creating an expense), an event is published to an AMQP topic exchange. Subscribing microservices consume the event to update local state, evaluate milestones, or issue alerts.

```mermaid
flowchart TD
    Producer["Expense Service"] -->|publish 'expense.created'| Exchange["Topic Exchange (expense_tracker_events)"]
    
    Exchange -->|binding 'expense.*'| Q1["Budget Events Queue"]
    Exchange -->|binding 'expense.*'| Q2["Analytics Events Queue"]
    Exchange -->|binding 'expense.*'| Q3["Achievement Events Queue"]

    Q1 --> BudSvc["Budget Service (Updates current spending)"]
    Q2 --> AnaSvc["Analytics Service (Invalidates cache & updates summary)"]
    Q3 --> AchSvc["Achievement Service (Evaluates 7-day streak & badges)"]
```

## 2. Event Catalog

| Routing Key | Producing Service | Consuming Services | Payload Summary |
|---|---|---|---|
| `expense.created` | Expense Service | Budget, Analytics, Achievement | `{ expenseId, userId, amount, category, date, paymentMode }` |
| `expense.updated` | Expense Service | Budget, Analytics | `{ expenseId, userId, amount, category, date }` |
| `expense.deleted` | Expense Service | Budget, Analytics | `{ expenseId, userId, amount, category, date }` |
| `income.created` | Income Service | Analytics | `{ incomeId, userId, amount, source, date }` |
| `budget.exceeded` | Budget Service | Notification | `{ userId, category, monthlyBudget, spent, exceededBy }` |
| `goal.completed` | Goals Service | Achievement, Notification | `{ goalId, userId, name, targetAmount, savedAmount }` |
| `receipt.processed` | Receipt Service | Achievement | `{ userId, merchant, amount, date }` |
| `achievement.unlocked`| Achievement Service| Notification | `{ userId, badgeName, badgeType, earnedAt }` |

## 3. Reliability and Dead Letter Queues (DLQ)
- All queues are configured as `durable: true`.
- Messages carry persistent delivery mode.
- Each queue specifies `x-dead-letter-exchange: expense_tracker_dlx`. If message processing fails after 3 retries, the message is routed to the Dead Letter Queue for investigation without blocking subsequent messages.


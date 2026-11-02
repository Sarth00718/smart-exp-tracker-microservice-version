# Database Architecture & Microservices Separation Analysis

## 1. Monolithic Database Overview

In the existing architecture, all entities reside in a single MongoDB database named `expense-tracker`. Eight Mongoose schemas share one connection pool:

```mermaid
erDiagram
    USER ||--o{ EXPENSE : owns
    USER ||--o{ INCOME : owns
    USER ||--o{ BUDGET : owns
    USER ||--o{ GOAL : owns
    USER ||--o{ ACHIEVEMENT : earns
    USER ||--o{ CHAT_HISTORY : participates
    USER ||--o{ SAVED_FILTER : configures
```

While the data model appears clean on the surface, service boundaries are routinely broken in query logic:
- `BudgetController` aggregates `Expense` collections directly.
- `AnalyticsController` joins counts and totals across `Expense`, `Income`, `Budget`, `Goal`, and `Achievement` within a single request.
- `AIController` retrieves records across all five transactional entities before constructing LLM context.
- `Achievements` logic queries `Expense`, `Budget`, and `Goal` directly to decide if a badge should be awarded.

---

## 2. Target Database-Per-Service Architecture

To eliminate cross-domain locking, isolated database failures, and query interference, each microservice must logically own its data store. In MongoDB Atlas, this is achieved by assigning dedicated logical databases (e.g., `set_auth`, `set_expenses`) with independent credentials and connection strings.

```mermaid
flowchart TD
    subgraph Data Stores
        AuthDB[(set_auth)]
        UserDB[(set_users)]
        ExpenseDB[(set_expenses)]
        IncomeDB[(set_income)]
        BudgetDB[(set_budgets)]
        GoalsDB[(set_goals)]
        AnalyticsDB[(set_analytics)]
        AIDB[(set_ai)]
        AchievementDB[(set_achievements)]
        NotificationDB[(set_notifications)]
    end

    AuthSvc[Auth Service] --> AuthDB
    UserSvc[User Service] --> UserDB
    ExpSvc[Expense Service] --> ExpenseDB
    IncSvc[Income Service] --> IncomeDB
    BudSvc[Budget Service] --> BudgetDB
    GoalSvc[Goals Service] --> GoalsDB
    AnaSvc[Analytics Service] --> AnalyticsDB
    AISvc[AI Assistant Service] --> AIDB
    AchSvc[Achievement Service] --> AchievementDB
    NotifSvc[Notification Service] --> NotificationDB
```

---

## 3. Detailed Data Ownership & Schema Definitions

### 3.1 Auth Database (`set_auth`)
- **Owned Collections:** `auth_credentials`, `refresh_tokens`, `biometric_credentials`
- **Fields:**
  - `_id`: ObjectId (maps to `userId`)
  - `email`: String (lowercase, unique)
  - `password`: String (bcrypt hash, excluded by default)
  - `firebaseUid`: String (sparse, unique)
  - `authProvider`: Enum (`local`, `firebase`, `both`)
  - `biometricCredentials`: Array of `{ credentialId, publicKey, counter, createdAt }`
  - `refreshTokens`: Array of `{ tokenHash, expiresAt, deviceId, issuedAt }`
- **Indexes:**
  - `{ email: 1, authProvider: 1 }` (unique)
  - `{ firebaseUid: 1 }` (sparse, unique)
  - `{ "biometricCredentials.credentialId": 1 }`

### 3.2 User Database (`set_users`)
- **Owned Collections:** `user_profiles`, `user_preferences`
- **Fields:**
  - `userId`: ObjectId (primary identifier from Auth)
  - `email`: String
  - `fullName`: String
  - `picture`: String
  - `preferences`: `{ colorScheme: 'blue'|'green'|'purple'|'orange'|'pink' }`
  - `categories`: Custom expense/income category configuration
  - `lastLogin`: Date
- **Indexes:**
  - `{ userId: 1 }` (unique)
  - `{ email: 1 }`

### 3.3 Expense Database (`set_expenses`)
- **Owned Collections:** `expenses`, `saved_filters`
- **Fields:**
  - `_id`: ObjectId
  - `userId`: ObjectId
  - `date`: Date
  - `category`: String
  - `amount`: Number (stored as positive float, 2 decimals)
  - `description`: String
  - `isRecurring`: Boolean
  - `paymentMode`: Enum (`Cash`, `Card`, `UPI`, `Net Banking`, `Wallet`, `Other`)
  - `tags`: Array of strings
  - `receiptMetadata`: `{ receiptId, merchant, scannedAt }`
- **Indexes:**
  - `{ userId: 1, date: -1 }` (compound: critical for chronologically ordered lists)
  - `{ userId: 1, category: 1, date: -1 }` (compound: category breakdown queries)
  - `{ userId: 1, amount: 1 }` (range queries)
  - `{ description: "text", tags: "text" }` (text search index)

### 3.4 Income Database (`set_income`)
- **Owned Collections:** `incomes`
- **Fields:**
  - `_id`: ObjectId
  - `userId`: ObjectId
  - `date`: Date
  - `source`: String
  - `amount`: Number
  - `description`: String
  - `isRecurring`: Boolean
- **Indexes:**
  - `{ userId: 1, date: -1 }` (compound: chronological pagination)
  - `{ userId: 1, source: 1 }` (source grouping)

### 3.5 Budget Database (`set_budgets`)
- **Owned Collections:** `budgets`, `monthly_category_spending` (materialized snapshot)
- **Fields:**
  - `userId`: ObjectId
  - `category`: String
  - `monthlyBudget`: Number
  - `alertThreshold`: Number (default 80%)
  - `currentMonthSpent`: Number (updated via `ExpenseCreated` / `ExpenseDeleted` events)
- **Indexes:**
  - `{ userId: 1, category: 1 }` (unique compound index)

### 3.6 Financial Goals Database (`set_goals`)
- **Owned Collections:** `goals`
- **Fields:**
  - `_id`: ObjectId
  - `userId`: ObjectId
  - `name`: String
  - `targetAmount`: Number
  - `currentAmount`: Number
  - `deadline`: Date
  - `category`: String
  - `isCompleted`: Boolean
- **Indexes:**
  - `{ userId: 1, createdAt: -1 }`
  - `{ userId: 1, deadline: 1 }`

### 3.7 Analytics Database (`set_analytics`)
- **Owned Collections:** `user_dashboard_summaries`, `daily_aggregates`
- **Design Pattern:** CQRS & Read-Model Projection.
- Rather than running 11 aggregations over transaction tables on every dashboard hit, the Analytics Service consumes `ExpenseCreated`, `ExpenseUpdated`, `ExpenseDeleted`, `IncomeCreated`, etc., updating a single pre-calculated `user_dashboard_summaries` document.
- **Document Structure:**
  - `userId`: ObjectId (unique)
  - `totalExpenses`: Number
  - `totalIncome`: Number
  - `monthExpenses`: Number
  - `monthIncome`: Number
  - `categoryBreakdown`: Key-value map of `{ [category]: total }`
  - `topCategories`: Array of `{ category, total, percentage }`
  - `lastUpdated`: Date
- **Query Complexity:** Reduces dashboard response time from $O(N)$ collection scans to an $O(1)$ indexed key lookup.

### 3.8 AI Assistant Database (`set_ai`)
- **Owned Collections:** `conversations`
- **Fields:**
  - `conversationId`: UUID string
  - `userId`: ObjectId
  - `title`: String
  - `messages`: Array of `{ role, content, timestamp, apiUsed }`
  - `lastMessageAt`: Date
  - `isActive`: Boolean
- **Indexes:**
  - `{ userId: 1, conversationId: 1 }` (unique)
  - `{ userId: 1, lastMessageAt: -1 }`

### 3.9 Achievement Database (`set_achievements`)
- **Owned Collections:** `achievements`, `user_stats_tracker`
- **Fields:**
  - `userId`: ObjectId
  - `badgeName`: Enum (`first_expense`, `expense_master`, `category_explorer`, `goal_achiever`, `budget_master`, `super_saver`, `tracking_streak_7`, `receipt_pro`)
  - `badgeType`: Enum (`milestone`, `achievement`, `streak`)
  - `earnedAt`: Date
- **Indexes:**
  - `{ userId: 1, badgeName: 1 }` (unique)

---

## 4. Cross-Service Data Management & Consistency

Direct database cross-querying is strictly prohibited in the microservice architecture. Cross-domain requirements are solved using two complementary patterns:

```mermaid
sequenceDiagram
    participant User
    participant Gateway
    participant ExpSvc as Expense Service
    participant Rabbit as Event Broker (RabbitMQ)
    participant BudSvc as Budget Service
    participant AnaSvc as Analytics Service
    participant AchSvc as Achievement Service

    User->>Gateway: POST /api/expenses
    Gateway->>ExpSvc: Forward request
    ExpSvc->>ExpSvc: Write Expense to set_expenses
    ExpSvc->>Rabbit: Publish ExpenseCreated event
    ExpSvc-->>Gateway: Return 201 Created
    Gateway-->>User: 201 Created (Instant)

    par Async Processing
        Rabbit->>BudSvc: Consume ExpenseCreated
        BudSvc->>BudSvc: Update currentMonthSpent & Check Alert
    and
        Rabbit->>AnaSvc: Consume ExpenseCreated
        AnaSvc->>AnaSvc: Increment totals & Invalidate Redis Cache
    and
        Rabbit->>AchSvc: Consume ExpenseCreated
        AchSvc->>AchSvc: Check milestone rules & award badges
    end
```

### Eventual Consistency & Idempotency
- Each event carries an `eventId` (UUID) and `timestamp`.
- Consumers track processed event IDs in an `idempotency_keys` collection to prevent duplicate execution when messages are re-delivered.
- Dead Letter Queues (DLQ) capture failed events after 3 exponential retries for administrative review.

---

## 5. MongoDB Atlas Connection & Workload Tuning

To support high concurrency and high throughput:
- **Connection Pool Size:** Configured to `minPoolSize: 5`, `maxPoolSize: 50` per replica. With 10 independent services running 2 replicas each, total connection count tops at $10 \times 2 \times 50 = 1,000$, well within standard MongoDB Atlas M10/M20 limits.
- **Write Concern:** `w: "majority"`, `j: true` for financial records (`expenses`, `income`), ensuring durability across replica nodes before returning confirmation.
- **Read Preference:** `readPreference: "secondaryPreferred"` for heavy read operations in Analytics and Reporting, relieving primary nodes of read contention.


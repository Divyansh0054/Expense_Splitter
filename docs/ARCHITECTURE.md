# SplitSmart - System Architecture & Engineering Design

This document details the architecture, layered structure, data flows, and design rationale behind **SplitSmart**.

---

## 1. High-Level Architecture Overview

SplitSmart is architected as a modular monorepo cleanly separated into `/client`, `/server`, and `/docs`. It uses strict layered separation of concerns on the backend and reactive state management on the frontend.

```mermaid
graph TD
    subgraph Client ["Client (React + Vite + TypeScript)"]
        UI["UI Pages & Components\n(Tailwind CSS)"]
        QueryCache["TanStack React Query\n(Server State & Cache)"]
        AuthCtx["Auth & Toast Contexts"]
        HTTPClient["API Client\n(Fetch with Auto Token Refresh)"]
        UI --> QueryCache
        UI --> AuthCtx
        QueryCache --> HTTPClient
        AuthCtx --> HTTPClient
    end

    subgraph Server ["Server (Node.js + Express + TypeScript)"]
        direction TB
        MW["Security & Validation Middlewares\n(Helmet, CORS, Auth, Zod Validator, Rate Limiter)"]
        Routes["Express Routers\n(/api/auth, /api/groups, /api/expenses, /api/settlements, /api/analytics)"]
        Controllers["Controllers\n(HTTP Unwrapping, Cookies, Status Codes)"]
        Services["Domain Services\n(Business Logic, Transaction Management)"]
        Algorithms["Core Algorithms\n(Split Calculator, Debt Simplifier)"]
        Repos["Repository Layer\n(Prisma Data Access & Queries)"]
        
        MW --> Routes
        Routes --> Controllers
        Controllers --> Services
        Services --> Algorithms
        Services --> Repos
    end

    subgraph Storage ["Persistent Storage"]
        Postgres[("PostgreSQL 16 Database\n(Prisma ORM with Migrations)")]
    end

    HTTPClient -- "HTTP/JSON + Cookies" --> MW
    Repos -- "SQL Queries & Transactions" --> Postgres
```

---

## 2. Request-Response Lifecycle Flow

When a user triggers an action (e.g. creating an expense with splits), the request travels through distinct layers:

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant Nginx as Client / Reverse Proxy
    participant MW as Middlewares (Auth + Zod)
    participant Ctrl as ExpenseController
    participant Svc as ExpenseService
    participant Algo as SplitCalculator
    participant Repo as ExpenseRepository
    participant DB as PostgreSQL

    User->>Nginx: POST /api/groups/:groupId/expenses
    Nginx->>MW: Forward with Bearer JWT
    MW->>MW: Verify Access Token (15m expiry)
    MW->>MW: Verify Group Membership (403 if unauthorized)
    MW->>MW: Validate Request Body Schema (Zod)
    MW->>Ctrl: Call ExpenseController.createExpense()
    Ctrl->>Svc: createExpense(groupId, userId, payload)
    Svc->>Algo: calculateSplits(totalAmount, splitType, participants)
    Algo-->>Svc: Exact integer paise splits (Sum === Total)
    Svc->>Repo: createWithSplits(expenseData, calculatedSplits)
    Repo->>DB: BEGIN Transaction
    Repo->>DB: INSERT INTO expenses (...)
    Repo->>DB: INSERT INTO expense_splits (...)
    Repo->>DB: COMMIT Transaction
    DB-->>Repo: Saved Expense with Splits
    Repo-->>Svc: Entity model
    Svc->>Repo: Log activity (EXPENSE_ADDED)
    Svc-->>Ctrl: Resulting Expense DTO
    Ctrl-->>User: HTTP 201 { success: true, data: { ... } }
```

---

## 3. Technology Stack & Design Decisions

### 3.1 Why Express + TypeScript on the Backend?
- **Predictability & Type Safety**: End-to-end type safety between database models, repositories, DTOs, and controllers ensures breaking schema changes are caught at compile time.
- **Layered Decoupling**: Express allows strict modularization:
  - **Routes**: URL definitions and middleware chaining.
  - **Controllers**: Parsing requests and mapping HTTP status codes.
  - **Services**: Pure business rules and orchestration.
  - **Repositories**: Database queries with Prisma transactions.
  - **Algorithms**: Independent pure functions with zero external dependencies, making them trivially unit testable.

### 3.2 Why PostgreSQL + Prisma ORM?
- **Relational Integrity**: Financial systems require strict referential integrity, foreign key cascades, and ACID transactions.
- **Atomic Multi-Row Transactions**: Recording an expense and its 10 member splits must succeed or fail as a single atomic unit (`prisma.$transaction`).
- **Composite Indexing**: Compound indexes on `(group_id, expense_date)` and `(group_id, created_at)` deliver $O(\log N)$ lookups during pagination and date filtering.

### 3.3 Why Integers in Paise (No Floats)?
- **IEEE 754 Floating-Point Hazards**: `0.1 + 0.2 = 0.30000000000000004`. Storing money in floating-point columns leads to penny rounding leakage over time.
- **Strict Integer Storage**: 1 INR = 100 paise. Every monetary quantity in the database and API payload is an integer. Division remainders are deterministically distributed 1 paisa at a time.

### 3.4 Why TanStack Query + Tailwind CSS on the Frontend?
- **Server Cache Invalidation**: Automatic query invalidation on mutation ensures that when an expense is recorded, balances, simplified debts, activity logs, and group totals update instantly.
- **Zero Redundant Fetching**: Caches group details and balances with configurable stale time, reducing server load.
- **Design Flexibility**: Tailwind CSS utility classes ensure high aesthetic polish, responsive layouts, and zero CSS bundle bloat.

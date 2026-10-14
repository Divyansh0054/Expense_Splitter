# SplitSmart - Database Architecture & Schema Design

This document details the PostgreSQL schema, entity relationships, constraints, and indexing rationale implemented via Prisma ORM.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    users ||--o{ group_members : "belongs to"
    users ||--o{ expenses : "pays for"
    users ||--o{ expense_splits : "owes share"
    users ||--o{ settlements : "pays / receives"
    users ||--o{ refresh_tokens : "owns"
    users ||--o{ activity_logs : "triggers"

    groups ||--o{ group_members : "contains"
    groups ||--o{ expenses : "contains"
    groups ||--o{ settlements : "contains"
    groups ||--o{ activity_logs : "records"

    expenses ||--o{ expense_splits : "divided into"

    users {
        text id PK
        text email UK
        text password_hash
        text name
        text avatar_url
        timestamp created_at
        timestamp updated_at
    }

    groups {
        text id PK
        text name
        text description
        text currency
        text invite_code UK
        timestamp created_at
        timestamp updated_at
    }

    group_members {
        text id PK
        text group_id FK
        text user_id FK
        enum role "ADMIN | MEMBER"
        timestamp joined_at
    }

    expenses {
        text id PK
        text group_id FK
        text paid_by_id FK
        integer amount "Stored strictly in paise"
        text description
        enum category "FOOD | TRANSPORT | UTILITIES..."
        enum split_type "EQUAL | EXACT | PERCENTAGE | SHARES"
        timestamp expense_date
        timestamp deleted_at "Soft delete flag"
        timestamp created_at
        timestamp updated_at
    }

    expense_splits {
        text id PK
        text expense_id FK
        text user_id FK
        integer amount "Share in paise"
        float percentage "Optional"
        integer shares "Optional"
    }

    settlements {
        text id PK
        text group_id FK
        text payer_id FK
        text payee_id FK
        integer amount "Amount in paise"
        text note
        timestamp settled_at
        timestamp created_at
    }

    activity_logs {
        text id PK
        text group_id FK
        text user_id FK
        text action
        jsonb metadata
        timestamp created_at
    }

    refresh_tokens {
        text id PK
        text user_id FK
        text token UK
        timestamp expires_at
        timestamp created_at
    }
```

---

## 2. Table Specifications & Fields

### `users`
- Stores user credentials and authentication profiles.
- `email`: Normalized lowercase with unique B-tree index for $O(\log N)$ authentication lookups.
- `password_hash`: Bcrypt hashed string (10 rounds).

### `groups`
- Represents a shared ledger of expenses and members.
- `currency`: Default `"INR"`.
- `invite_code`: Cryptographically random unique string used for shareable join links.

### `group_members`
- Junction table managing group membership and authorization roles.
- `role`: Enum `ADMIN` or `MEMBER`.
- Constraint `@@unique([groupId, userId])` prevents duplicate memberships.

### `expenses`
- Represents an expense transaction.
- `amount`: **32-bit Integer in paise**. No floats. (e.g. ₹1,250.50 is stored as `125050`).
- `deleted_at`: Nullable timestamp supporting non-destructive soft deletes. Deleted expenses are omitted from active balance computations.

### `expense_splits`
- Represents each participant's calculated share in an expense.
- `amount`: Exact integer amount in paise.
- Invariant enforced by domain logic: $\sum (\text{split.amount}) \equiv \text{expense.amount}$.

### `settlements`
- Represents an explicit payment between two members (e.g., UPI, cash transfer).
- `payerId` and `payeeId`: Foreign keys to `users`. Domain constraint enforces `payerId != payeeId`.

### `activity_logs`
- Audit trail recording group events (`EXPENSE_ADDED`, `SETTLEMENT_RECORDED`, etc.).
- `metadata`: Flexible JSONB payload capturing contextual details without schema churn.

### `refresh_tokens`
- Stores persistent 7-day refresh tokens supporting token rotation.

---

## 3. Indexing Strategy & Query Optimization

| Index | Target Table | Type | Rationale & Query Benefit |
| :--- | :--- | :--- | :--- |
| `users(email)` | `users` | Unique B-tree | Instant lookup during login and registration. |
| `group_members(group_id, user_id)` | `group_members` | Unique Composite | Enforces 1 membership per user/group and optimizes authorization checks in `requireGroupMember` middleware. |
| `group_members(user_id)` | `group_members` | B-tree | Accelerates "My Groups" listing on the user dashboard. |
| `expenses(group_id, expense_date)` | `expenses` | Composite B-tree | Enables efficient index-range scans when filtering expenses by date range and ordering chronologically with pagination. |
| `expenses(deleted_at)` | `expenses` | Partial / B-tree | Allows the database to quickly exclude soft-deleted records from ledger balance aggregations. |
| `expense_splits(expense_id, user_id)` | `expense_splits` | Unique Composite | Prevents duplicate splits for the same user in an expense. |
| `settlements(group_id, settled_at)` | `settlements` | Composite B-tree | Accelerates retrieval of payment histories ordered by date. |
| `activity_logs(group_id, created_at)` | `activity_logs` | Composite B-tree | Optimizes timeline feed rendering in reverse chronological order (`LIMIT 50`). |
| `refresh_tokens(token)` | `refresh_tokens` | Unique B-tree | Constant time token verification during token rotation. |

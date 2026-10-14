# SplitSmart 💸

> **Production-Quality Expense-Splitting & Debt Simplification Web Application**  
> A portfolio full-stack project engineered with precision, zero floating-point discrepancies, and intuitive analytics.

[![SplitSmart CI Pipeline](https://github.com/splitsmart/splitsmart/actions/workflows/ci.yml/badge.svg)](https://github.com/splitsmart/splitsmart/actions/workflows/ci.yml)
[![Node.js Version](https://img.shields.io/badge/Node.js-v20%2B-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## 🌟 Key Features

1. **Integer-Safe Financial Arithmetic**:
   - All monetary values are strictly represented and stored as **integers in paise** (1 INR = 100 paise).
   - Zero floating-point drift or penny leakage.
   - Deterministic 1-paisa remainder allocation during uneven splits.

2. **4 Comprehensive Split Types**:
   - **`EQUAL`**: Split evenly among all or selected participants with remainder distribution.
   - **`EXACT`**: Custom rupee shares with exact sum validation.
   - **`PERCENTAGE`**: Proportional splits ensuring exactly 100% total.
   - **`SHARES`**: Weighted ratio allocations (e.g., 2 shares vs 1 share).

3. **Greedy Debt Simplification**:
   - Pure algorithmic optimization minimizing settlement transfers to at most $(N - 1)$ transactions.
   - Preserves exact individual net wealth while eliminating transitive and circular debts.

4. **Group Management & Role-Based Access Control**:
   - Roles: `ADMIN` and `MEMBER`.
   - Granular authorization: 403 Forbidden on unauthorized group or expense access.
   - Shareable invite links and invite codes for seamless onboarding.

5. **Direct Settlements & Audit Trails**:
   - Record peer-to-peer payments (UPI, Cash) with real-time balance zeroing.
   - Chronological activity log per group.

6. **Interactive Analytics Dashboard**:
   - Visualized with **Recharts**:
     - Monthly spending trends.
     - Category breakdown donut chart.
     - Member contribution comparison (Paid vs Share).

7. **Security & Production-Grade Auth**:
   - Short-lived Access Token (15 min) in memory.
   - Long-lived Refresh Token (7 days) in `httpOnly` secure cookie with automated rotation.
   - Bcrypt password hashing (10 rounds).
   - Helmet security headers, CORS origin enforcement, and auth rate limiting.

---

## 🛠️ Tech Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router v7, TanStack Query v5, Recharts, Lucide Icons |
| **Backend** | Node.js, Express, TypeScript, Zod, Bcrypt, JsonWebToken, Pino, Pino-Http, Helmet, Express-Rate-Limit |
| **Database** | PostgreSQL 16, Prisma ORM (Migrations & Seeding) |
| **Testing** | Vitest, Supertest, React Testing Library (59 passing tests) |
| **DevOps** | Docker, Multi-Stage Dockerfiles, Docker Compose, GitHub Actions CI |

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- Node.js `v20.x` or higher
- npm `v10.x` or higher
- PostgreSQL running locally (or use Docker Compose)

### 1. Clone & Install
```bash
git clone https://github.com/your-username/splitsmart.git
cd Expense_Splitter

# Install all workspace dependencies
npm install
```

### 2. Configure Environment Variables
```bash
# Server configuration
cp server/.env.example server/.env
```

### 3. Setup Database (Prisma Migrations & Seed)
```bash
cd server
# Generate client
npx prisma generate

# Apply migrations
npx prisma migrate dev --name init

# Seed database with demo users, trip expenses, and settlements
npm run seed
cd ..
```

### 4. Run Development Servers
```bash
# Terminal 1: Start Backend API (Port 5000)
npm run dev:server

# Terminal 2: Start Frontend Client (Port 5173)
npm run dev:client
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## 🐳 Running with Docker Compose

To boot PostgreSQL, Backend API, and Frontend with Nginx in one command:

```bash
docker-compose up --build
```
- Frontend: **[http://localhost:3000](http://localhost:3000)**
- Backend API: **[http://localhost:5000/api/health](http://localhost:5000/api/health)**
- PostgreSQL: `localhost:5432`

---

## 🔑 Demo Login Credentials

The seed script creates realistic demo users with pre-populated expenses, splits, and settlements:

| Name | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Rahul Sharma** | `rahul@splitsmart.dev` | `Password123!` | Group Admin |
| **Priya Patel** | `priya@splitsmart.dev` | `Password123!` | Member |
| **Amit Verma** | `amit@splitsmart.dev` | `Password123!` | Member |
| **Sneha Rao** | `sneha@splitsmart.dev` | `Password123!` | Member |

*(Tip: On the Login page, click the **Quick Demo Login** buttons for 1-click evaluation!)*

---

## 🧪 Running Tests & Validation

SplitSmart includes **59 automated tests** covering pure algorithms, edge cases, randomized balance conservation fuzz tests, and full Supertest API integration tests.

```bash
# Run all unit & integration tests
npm test

# Run TypeScript typechecks
npm run typecheck

# Run ESLint validation
npm run lint

# Build production bundles
npm run build
```

---

## 📡 REST API Reference

### Auth Endpoints (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user account |
| `POST` | `/api/auth/login` | Login and receive access token + cookie |
| `POST` | `/api/auth/refresh` | Rotate and issue new access & refresh tokens |
| `POST` | `/api/auth/logout` | Revoke session and clear cookie |
| `GET` | `/api/auth/me` | Fetch current authenticated user |

### Group Endpoints (`/api/groups`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/groups` | List current user's groups with balances |
| `POST` | `/api/groups` | Create a new group (creator becomes Admin) |
| `POST` | `/api/groups/join` | Join group via invite code |
| `GET` | `/api/groups/:id` | Fetch group details and members |
| `PATCH` | `/api/groups/:id` | Update group name/description (Admin only) |
| `DELETE` | `/api/groups/:id` | Delete group when balances are settled (Admin only) |
| `POST` | `/api/groups/:id/members` | Add member by email |
| `DELETE` | `/api/groups/:id/members/:userId` | Remove member (Admin only) |
| `POST` | `/api/groups/:id/leave` | Leave group (must be settled) |
| `GET` | `/api/groups/:id/balances` | Calculate per-member net balances |
| `GET` | `/api/groups/:id/simplified-debts` | Run greedy debt simplification |
| `GET` | `/api/groups/:id/activity` | Fetch recent group activity feed |

### Expense Endpoints (`/api/groups/:id/expenses`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/groups/:id/expenses` | Paginated expenses with search & filters |
| `POST` | `/api/groups/:id/expenses` | Add expense with calculated splits (Transaction) |
| `GET` | `/api/groups/:id/expenses/:expId` | Fetch single expense details |
| `PATCH` | `/api/groups/:id/expenses/:expId` | Update expense and recalculate splits |
| `DELETE` | `/api/groups/:id/expenses/:expId` | Soft delete expense |

### Settlement & Analytics Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/groups/:id/settlements` | Fetch settlement payment history |
| `POST` | `/api/groups/:id/settlements` | Record a direct payment between members |
| `GET` | `/api/groups/:id/analytics` | Fetch monthly trends and category metrics |

---

## 📚 In-Depth Technical Documentation

Explore the comprehensive engineering documentation generated in `/docs`:
- 🏛️ [Architecture & Request Flow](file:///c:/Users/Lenovo/Desktop/Expense_Splitter/docs/ARCHITECTURE.md)
- 🗄️ [Database Schema & Indexing Rationale](file:///c:/Users/Lenovo/Desktop/Expense_Splitter/docs/DATABASE.md)
- 🧮 [Algorithms, Rounding & Complexity Proofs](file:///c:/Users/Lenovo/Desktop/Expense_Splitter/docs/ALGORITHMS.md)
- 🔒 [Authentication & Security Deep-Dive](file:///c:/Users/Lenovo/Desktop/Expense_Splitter/docs/AUTH.md)
- 🎓 [50 Campus & Interview Prep Questions](file:///c:/Users/Lenovo/Desktop/Expense_Splitter/docs/INTERVIEW_PREP.md)

---

## 📄 License
This project is open-source under the [MIT License](LICENSE).

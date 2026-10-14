# SplitSmart - Authentication & Security Architecture

This document outlines the authentication lifecycle, cryptographic primitives, token rotation scheme, and threat model mitigations implemented in **SplitSmart**.

---

## 1. Authentication Lifecycle & Token Flow

SplitSmart implements a dual-token authentication pattern:
1. **Access Token**: Short-lived (15 minutes), signed JSON Web Token (JWT) sent via the `Authorization: Bearer <token>` header. Contains `{ userId, email }`.
2. **Refresh Token**: Long-lived (7 days), signed token persisted in the PostgreSQL `refresh_tokens` table and transmitted via a secure `httpOnly` cookie named `refreshToken`.

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant API as Express Server
    participant DB as PostgreSQL DB

    Note over User, API: 1. Login / Registration
    User->>API: POST /api/auth/login { email, password }
    API->>DB: Find user by email
    API->>API: Verify bcrypt hash
    API->>API: Generate Access Token (15 min)
    API->>API: Generate Refresh Token (7 days)
    API->>DB: INSERT INTO refresh_tokens (userId, token, expiresAt)
    API-->>User: 200 OK + Set-Cookie: refreshToken (httpOnly, sameSite=lax) + JSON { accessToken, user }

    Note over User, API: 2. Authenticated API Requests
    User->>API: GET /api/groups with Header "Authorization: Bearer <accessToken>"
    API->>API: Verify Access Token signature
    API-->>User: 200 OK with Group Data

    Note over User, API: 3. Token Expiration & Silent Refresh
    User->>API: GET /api/groups (Access Token Expired)
    API-->>User: 401 Unauthorized { error: { code: "UNAUTHORIZED" } }
    User->>API: POST /api/auth/refresh (Cookie: refreshToken)
    API->>API: Verify Refresh Token signature
    API->>DB: Look up token & check expiresAt
    API->>DB: DELETE FROM refresh_tokens WHERE token = oldToken (Token Rotation)
    API->>API: Issue new Access Token & new Refresh Token
    API->>DB: INSERT INTO refresh_tokens (userId, newToken)
    API-->>User: 200 OK + New Cookie + JSON { accessToken }
    User->>API: Retry original request with new Access Token
    API-->>User: 200 OK
```

---

## 2. Threat Model & Security Mitigations

### 2.1 Cross-Site Scripting (XSS) Mitigation
- **The Threat**: Malicious JavaScript injected via third-party packages or input injection can read browser `localStorage` and steal credentials.
- **SplitSmart Mitigation**:
  - The long-lived refresh token is stored exclusively in an **`httpOnly`** cookie. `document.cookie` cannot access it via JavaScript under any circumstances.
  - The access token lives in memory or short-term storage with a strict **15-minute expiration limit**, ensuring that even if stolen, an attacker's window is extremely narrow.
  - React automatically escapes variables rendered in JSX, preventing script injection.

### 2.2 Cross-Site Request Forgery (CSRF) Mitigation
- **The Threat**: An attacker tricks an authenticated browser into submitting unauthorized requests to `/api/groups/...`.
- **SplitSmart Mitigation**:
  - State-modifying operations (creating expenses, deleting groups, recording settlements) require the `Authorization: Bearer <token>` header. Browsers never automatically send custom headers on cross-site form submissions.
  - The `refreshToken` cookie is configured with `sameSite: 'lax'`, preventing cross-site POST requests from transmitting the cookie.
  - CORS policy strictly restricts origin headers to the configured `CLIENT_URL` in production environments.

### 2.3 Password Security
- Passwords are never stored in plaintext.
- Hashed using **`bcrypt`** with a work factor of 10 rounds, incorporating an automated cryptographic salt per user.

### 2.4 Token Rotation & Replay Detection
- Every time `/api/auth/refresh` is invoked, the previous refresh token is immediately deleted from the database.
- A new refresh token is issued and stored.
- If a compromised token is reused after rotation, the database lookup fails and returns `401 Unauthorized`, neutralizing the session.

### 2.5 Brute-Force Rate Limiting
- The `/api/auth/login` and `/api/auth/register` endpoints are protected by `express-rate-limit`.
- Enforces a threshold of 30 attempts per 15-minute rolling window per IP address, preventing dictionary and credential-stuffing attacks.

### 2.6 HTTP Security Headers (Helmet)
- Server employs `helmet` middleware, automatically applying:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN` (prevents clickjacking)
  - `Strict-Transport-Security` (HSTS in production)
  - `Content-Security-Policy` protections

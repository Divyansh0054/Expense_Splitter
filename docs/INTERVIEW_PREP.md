# SplitSmart - 50 Technical Interview Questions & Answers

This document contains 50 interview questions and concise, production-grade answers based directly on the **SplitSmart** codebase. Ideal for campus placements, system design rounds, and full-stack engineering interviews.

---

## Category 1: Architecture & Design Choices (Q1 – Q10)

### 1. Why did you choose a layered architecture (`routes -> controllers -> services -> repositories`)?
**Answer**: It enforces the Single Responsibility Principle. Routes define endpoints; controllers handle HTTP contracts and status codes; services encapsulate pure business logic and transaction boundaries; repositories manage database queries. This makes components independently mockable and unit-testable without spinning up an HTTP server or database.

### 2. Why is the algorithms layer separated from the services layer?
**Answer**: Split calculations and debt simplification are pure functions with no database or network I/O. Decoupling them as pure algorithms makes them deterministic, $100\%$ portable, and allows comprehensive unit testing and property-based fuzz testing in milliseconds.

### 3. How do you handle centralized errors in Express?
**Answer**: We created an `AppError` class hierarchy (`NotFoundError`, `BadRequestError`, `ForbiddenError`, `UnauthorizedError`) with HTTP status codes and error codes. A central Express error middleware catches all errors, logs them using Pino, formats Zod validation errors, and returns a uniform JSON envelope: `{ success: false, error: { code, message, details? } }`.

### 4. Why use TanStack Query (React Query) instead of Redux for frontend state?
**Answer**: In an expense-splitting app, over $90\%$ of state is server state (expenses, balances, settlements). TanStack Query manages caching, automatic background re-fetching, and cache invalidation on mutations natively. Redux would introduce hundreds of lines of boilerplate reducers and actions without native stale-while-revalidate benefits.

### 5. Why did you pick Vite over Create React App or Next.js?
**Answer**: Vite leverages native ES Modules (ESM) in development for near-instant HMR (hot module replacement) and Rollup for optimized production tree-shaking. SplitSmart is a single-page authenticated web application where client-side rendering is ideal and server-side rendering (SSR) is not required for SEO behind a login wall.

### 6. What is the role of Zod in both client and server?
**Answer**: Zod provides runtime schema validation with static TypeScript type inference (`z.infer<typeof schema>`). On the backend, it validates request bodies, route parameters, and query strings. On the frontend, it integrates with `react-hook-form` via `@hookform/resolvers/zod` to prevent invalid submissions before sending network packets.

### 7. How does the group authorization middleware work?
**Answer**: The `requireGroupMember` middleware extracts `groupId` from URL parameters or request body and queries the `group_members` table for the authenticated user's ID. If no membership record exists, it immediately halts request processing with a `403 Forbidden` error.

### 8. What is the difference between admin privileges and normal member privileges?
**Answer**: Standard members can view ledger details, add/edit expenses, record settlements, and invite new members. Only users with the `ADMIN` role can update group metadata, remove other members, or delete the group.

### 9. Why use Pino over Winston or `console.log`?
**Answer**: Pino is an asynchronous, high-throughput JSON logger that incurs minimal overhead on the Node.js event loop. It emits structured JSON in production for log aggregators (Datadog, Elastic) and uses `pino-pretty` for human-readable console output in development.

### 10. Why did you avoid Tailwind pre-built component libraries and build custom components?
**Answer**: Building custom `Button`, `Modal`, `Input`, `Badge`, and `Card` components demonstrates core frontend architectural capability, ensures full control over accessibility and CSS bundle weight, and eliminates external design dependencies.

---

## Category 2: Financial Precision & Algorithms (Q11 – Q20)

### 11. Why store amounts in paise as integers rather than floats or decimals?
**Answer**: IEEE 754 floating-point arithmetic cannot represent base-10 fractions accurately (e.g. `0.1 + 0.2 === 0.30000000000000004`). In a shared ledger with thousands of entries, floating-point drift creates penny discrepancies. Storing integers in paise guarantees exact arithmetic with zero precision leakage.

### 12. How do you handle uneven division in equal splits (e.g. ₹100 split 3 ways)?
**Answer**: Total paise is 10,000. Base share: $\lfloor 10000 / 3 \rfloor = 3333$. Remainder: $10000 \pmod 3 = 1$ paisa. We deterministically distribute 1 extra paisa to the first remainder members. Member 1 pays 3334 paise, Member 2 pays 3333 paise, and Member 3 pays 3333 paise. The sum is exactly 10,000 paise.

### 13. What is the Greedy Debt Simplification algorithm?
**Answer**: It converts a complex web of pairwise debts into the minimal number of direct settlement transfers. It computes each member's net balance, partitions them into creditors ($B_i > 0$) and debtors ($B_i < 0$), and greedily matches the largest debtor with the largest creditor at each step until all balances are zero.

### 14. What is the maximum number of transactions produced by debt simplification?
**Answer**: At most $N - 1$ transactions, where $N$ is the number of participants with non-zero balances. Each greedy step completely eliminates at least one participant from the ledger, except the last transaction which eliminates both remaining participants.

### 15. Does debt simplification change the net financial position of any individual?
**Answer**: No. The algorithm strictly preserves the net balance invariant: for every individual $u$, $\text{Amount Received} - \text{Amount Paid} \equiv B_u$. Net wealth is preserved exactly; only the counterparty is optimized.

### 16. What is the time complexity of the debt simplification algorithm?
**Answer**: $O(N \log N)$ where $N$ is the number of group members. Sorting or using priority heaps takes $O(N \log N)$ initially, and each of the at most $N-1$ extraction and reinsertion steps takes $O(\log N)$.

### 17. How do percentage splits handle rounding errors?
**Answer**: Each member's raw share is calculated as $\lfloor (T \cdot p_i) / 100 \rfloor$. If rounding down leaves a remainder of $r$ paise, SplitSmart deterministically assigns 1 paisa to the first $r$ members, guaranteeing that the split amounts always sum to $T$.

### 18. How do share splits work?
**Answer**: Given individual integer shares $s_i$ and total shares $S = \sum s_i$, each member pays $\lfloor (T \cdot s_i) / S \rfloor$. Any fractional remainder $r = T - \sum \text{shares}$ is distributed 1 paisa at a time to the first participants who have positive shares.

### 19. How did you test debt simplification against edge cases?
**Answer**: We wrote unit tests covering 2-person debt, 3-person chains ($A \to B \to C$), 3-person circular debts ($A \to B \to C \to A$ which resolves to 0 transactions), and a 50-iteration randomized property-based fuzz test generating random transactions across 3–10 members and asserting balance conservation.

### 20. What is a circular debt edge case?
**Answer**: When Alice owes Bob ₹50, Bob owes Charlie ₹50, and Charlie owes Alice ₹50. The net balance for all three members is ₹0. The debt simplification algorithm partitions them into 0 creditors and 0 debtors, outputting 0 transactions.

---

## Category 3: Concurrency, Database & Transactions (Q21 – Q28)

### 21. Why is a database transaction necessary when creating an expense?
**Answer**: Creating an expense requires writing to both the `expenses` table and the `expense_splits` table. If the database crashes after writing the expense header but before writing the splits, the ledger becomes corrupted. Wrapping both operations in `prisma.$transaction()` guarantees atomicity (ACID).

### 22. Why did you use soft deletes for expenses instead of hard deletes?
**Answer**: Hard deleting an expense destroys historical audit trails and can orphan activity logs. Using `deleted_at: DateTime?` preserves historical provenance, allows recovery, and lets queries easily exclude deleted records via `WHERE deleted_at IS NULL`.

### 23. What indexes did you create and why?
**Answer**:
1. `expenses(group_id, expense_date)`: Accelerates chronological expense listing with pagination and date filters.
2. `group_members(group_id, user_id)`: Accelerates membership verification on every authenticated request.
3. `refresh_tokens(token)`: Delivers constant-time $O(1)$ token lookup during rotation.

### 24. How do you prevent duplicate memberships in the same group?
**Answer**: Via a compound unique constraint in Prisma: `@@unique([groupId, userId])` on the `group_members` table, which creates a unique composite B-tree index in PostgreSQL.

### 25. How do you prevent a member from leaving a group if they owe money?
**Answer**: Before removing a membership record, the `GroupService.leaveGroup()` method computes the current group ledger. If `userNetBalance !== 0`, it rejects the request with an error: *"Cannot leave group with unsettled balances. Settle up first."*

### 26. How do you ensure the last admin cannot abandon a group?
**Answer**: In `leaveGroup()`, if the member has role `ADMIN`, the service queries `groupMember.count({ where: { groupId, role: 'ADMIN' } })`. If the count is $\le 1$, the operation is rejected.

### 27. What happens if two users create expenses concurrently?
**Answer**: Each expense creation runs within its own transaction inserting discrete rows into `expenses` and `expense_splits`. Because balances are dynamically computed from active ledger entries rather than stored as mutable counters on the group row, there is no row-level write contention or lost update hazard.

### 28. What are the pros and cons of computing balances dynamically vs maintaining a running balance table?
**Answer**:
- **Dynamic computation (SplitSmart)**: Ensures $100\%$ consistency with zero chance of balance drift after edits, soft deletes, or settlements.
- **Trade-off**: Requires aggregating rows on read. For groups with $< 10,000$ expenses, this takes $< 2\text{ ms}$ in PostgreSQL. For millions of expenses, periodic balance snapshots can be introduced.

---

## Category 4: Security & Authentication (Q29 – Q36)

### 29. Why use both an access token and a refresh token?
**Answer**: An access token is short-lived (15 minutes) and stateless (verified via CPU signature), reducing database lookups. A refresh token is long-lived (7 days) and stored in the database, allowing immediate session revocation while minimizing the vulnerability window if an access token is intercepted.

### 30. Why store the refresh token in an `httpOnly` cookie rather than `localStorage`?
**Answer**: `localStorage` is accessible to any JavaScript running on the page. If a vulnerability exists in any npm package (XSS), the token can be exfiltrated. An `httpOnly` cookie cannot be read by JavaScript under any circumstances.

### 31. How does SplitSmart mitigate Cross-Site Request Forgery (CSRF)?
**Answer**:
1. All state-changing API endpoints require the `Authorization: Bearer <token>` header, which browsers never automatically attach on cross-site form submissions.
2. The refresh cookie uses `SameSite: Lax`, ensuring it is not sent on cross-site POST requests.

### 32. What is Refresh Token Rotation and why is it important?
**Answer**: Each time `/api/auth/refresh` is called, the old refresh token is deleted from the database and a new token pair is issued. If a compromised refresh token is replayed by an attacker, the lookup fails, protecting the account.

### 33. Why use `bcrypt` instead of SHA-256 or MD5 for passwords?
**Answer**: SHA-256 and MD5 are general-purpose cryptographic hashes optimized for speed, making them vulnerable to GPU brute-force attacks. Bcrypt is a slow, salted, key-derivation function with an adjustable work factor (10 rounds) designed specifically to resist hardware cracking.

### 34. How does rate limiting protect authentication endpoints?
**Answer**: Using `express-rate-limit`, we restrict login and registration attempts to 30 requests per 15-minute window per IP. This prevents automated dictionary attacks, credential stuffing, and resource exhaustion.

### 35. What is the purpose of Helmet middleware?
**Answer**: Helmet sets secure HTTP response headers, preventing MIME-type sniffing (`X-Content-Type-Options: nosniff`), disabling `iframe` embedding to prevent clickjacking (`X-Frame-Options: SAMEORIGIN`), and removing the `X-Powered-By: Express` header.

### 36. How are invite links secured?
**Answer**: Each group generates a high-entropy unique `inviteCode` (e.g. UUID). Users cannot guess group IDs sequentially, and join requests validate existing membership before granting access.

---

## Category 5: Scaling & Performance (Q37 – Q43)

### 37. How would you scale SplitSmart to support 10 million users?
**Answer**:
1. **Database Read Replicas**: Route read queries (viewing expenses, analytics) to read replicas.
2. **Ledger Sharding / Partitioning**: Partition the `expenses` and `expense_splits` tables by `group_id` via PostgreSQL hash partitioning.
3. **Redis Caching**: Cache computed balances and simplified debts in Redis with invalidation when an expense or settlement is modified.
4. **Stateless API Tier**: Run multiple Node.js instances behind an Nginx or AWS ALB load balancer.

### 38. How would you handle groups with 50,000+ expenses?
**Answer**: Instead of computing net balances from the origin of time, introduce a **Snapshot Ledger Pattern**: once a month or when a group fully settles, create a balance checkpoint row. Current balance queries then only aggregate expenses created after the latest checkpoint.

### 39. Why did you implement pagination on the expense list?
**Answer**: Fetching 10,000 expenses at once creates heavy database I/O, large JSON payload serialization overhead, and DOM lag on the frontend. Keyset or offset-limit pagination (`limit=20`) ensures predictable sub-10ms response times regardless of total group volume.

### 40. How does the frontend optimize chart re-renders?
**Answer**: Recharts components are isolated in dedicated subcomponents (`MonthlySpendingChart`, `CategoryPieChart`) and utilize memoized data transforms (`useMemo`) to prevent unnecessary recalculations when parent states change.

### 41. How does the API client handle automatic token refresh without race conditions?
**Answer**: In `client.ts`, an `isRefreshing` boolean flag and a `refreshSubscribers` queue ensure that if 5 concurrent requests fail with 401 simultaneously, only one refresh request is dispatched. The other 4 requests wait in memory and retry with the new token once resolved.

### 42. What is the impact of Nginx reverse proxying in production?
**Answer**: Nginx terminates SSL/TLS, serves static assets (HTML, CSS, JS) with 1-year cache headers and Gzip compression, and proxies `/api/` traffic to Node.js, freeing Express from serving static files.

### 43. Why is Node.js well-suited for this I/O-bound workload?
**Answer**: Expense management involves primarily I/O-bound operations (database queries, network requests, JSON serialization). Node.js's non-blocking event loop handles thousands of concurrent requests with a low memory footprint without thread context-switching overhead.

---

## Category 6: Testing & DevOps (Q44 – Q48)

### 44. What is the difference between your unit tests and integration tests?
**Answer**:
- **Unit tests**: Test isolated algorithms (`splitCalculator`, `debtSimplifier`) with pure inputs and zero I/O, verifying edge cases and rounding invariants.
- **Integration tests**: Test complete HTTP request lifecycles using Supertest and Express, exercising route middlewares, authentication tokens, Zod validation, services, and database mock interactions.

### 45. How did you structure integration tests without requiring an active PostgreSQL daemon?
**Answer**: We designed an in-memory database mock provider (`mockDb.ts`) that mocks Prisma Client's API surface (`findUnique`, `create`, `deleteMany`, `$transaction`). This ensures tests run in CI and local machines with zero flake and sub-second execution speed.

### 46. What does your GitHub Actions CI pipeline validate?
**Answer**:
1. Dependency integrity (`npm ci`)
2. TypeScript compilation and type safety (`npm run typecheck`)
3. Code quality and formatting rules (`npm run lint`)
4. Full unit and integration test suite (`npm test`)
5. Production bundle build verification (`npm run build`)

### 47. Explain the multi-stage Docker build for the backend and frontend.
**Answer**:
- **Backend**: Stage 1 installs all devDependencies, runs Prisma generation, and compiles TypeScript. Stage 2 copies only compiled JavaScript (`dist/`) and production dependencies (`npm ci --only=production`), reducing the image size by over $70\%$.
- **Frontend**: Stage 1 builds the Vite bundle into static assets. Stage 2 copies the assets into a lightweight Alpine Nginx image.

### 48. How does `docker-compose.yml` coordinate service startup?
**Answer**: It uses container healthchecks: `postgres` runs `pg_isready`. The `server` service specifies `depends_on: { postgres: { condition: service_healthy } }`, guaranteeing the Node server does not boot until PostgreSQL is fully accepting connections.

---

## Category 7: Future Improvements & Trade-offs (Q49 – Q50)

### 49. What are the key architectural trade-offs in this system?
**Answer**:
1. **Dynamic balance calculation vs pre-aggregated balance rows**: We traded write-time balance updates for read-time aggregation to guarantee zero balance corruption from concurrency or soft deletes.
2. **Greedy debt simplification vs optimal NP-hard subset-sum simplification**: Greedy matching guarantees at most $N-1$ transactions in $O(N \log N)$ time. True minimum-transaction simplification is NP-hard (subset sum / partition problem). For realistic expense groups ($N \le 50$), greedy is practically optimal and computationally instantaneous.

### 50. If you had 2 more weeks on this project, what features would you build?
**Answer**:
1. **Receipt OCR scanning**: Upload bill images and parse line items using Tesseract or Google Cloud Vision API.
2. **Multi-currency exchange rates**: Integrate real-time forex rates (e.g. Open Exchange Rates) to convert international expenses to the group base currency.
3. **Web Push notifications**: Notify users when an expense is recorded or when they are mentioned in a split.
4. **WebSocket real-time updates**: Use Socket.io to push real-time balance updates to active group viewers.

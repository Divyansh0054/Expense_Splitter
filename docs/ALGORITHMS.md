# SplitSmart - Algorithmic Foundations

This document provides mathematical formulations, worked examples, complexity analyses, and proofs of correctness for SplitSmart's two core algorithms:
1. **Integer-Safe Split Calculation & Deterministic Remainder Distribution**
2. **Greedy Debt Simplification (Bipartite Balance Minimization)**

---

## 1. Split Calculation & Remainder Distribution

### 1.1 The Integer-Safe Requirement
In financial software, floating-point arithmetic introduces rounding loss:
```javascript
// Floating point hazards
0.1 + 0.2 === 0.30000000000000004
100 / 3 === 33.333333333333336
```
To eliminate rounding discrepancies, SplitSmart enforces:
$$\text{Total Amount } T \in \mathbb{Z}^+ \quad (\text{stored in paise})$$
$$\sum_{i=1}^{N} \text{Split}_i \equiv T$$

### 1.2 The 4 Split Types

#### A. EQUAL Split
Given total amount $T$ in paise and $N$ members:
1. Base share: $b = \lfloor T / N \rfloor$
2. Remainder: $r = T \pmod N$
3. Deterministic Assignment:
   $$\text{Split}_i = \begin{cases} b + 1 & \text{for } i \in [1, r] \\ b & \text{for } i \in [r + 1, N] \end{cases}$$

**Worked Example:**
- Bill: ₹100.00 ($T = 10,000$ paise), $N = 3$ members.
- $b = \lfloor 10000 / 3 \rfloor = 3333$ paise (₹33.33).
- $r = 10000 \pmod 3 = 1$ paisa.
- Member 1: $3333 + 1 = 3334$ paise (₹33.34).
- Member 2: $3333$ paise (₹33.33).
- Member 3: $3333$ paise (₹33.33).
- $\text{Sum} = 3334 + 3333 + 3333 = 10,000$ paise. Zero discrepancy.

#### B. EXACT Split
Each participant's share $a_i$ is explicitly specified in paise:
$$\text{Constraint: } \sum_{i=1}^N a_i = T, \quad a_i \ge 0$$
If the sum does not equal $T$ exactly, validation rejects the request with HTTP 400.

#### C. PERCENTAGE Split
Each participant has a percentage $p_i$ such that $\sum p_i = 100$:
1. $a_i = \lfloor (T \cdot p_i) / 100 \rfloor$
2. Remainder $r = T - \sum_{i=1}^N a_i$
3. Distribute $r$ paise (1 paisa each) to the first $r$ members.

#### D. SHARES Split
Each participant has an integer share $s_i \ge 0$ with total shares $S = \sum s_i > 0$:
1. $a_i = \lfloor (T \cdot s_i) / S \rfloor$
2. Remainder $r = T - \sum a_i$
3. Distribute $r$ paise (1 paisa each) to the first $r$ members who have $s_i > 0$.

---

## 2. Debt Simplification Algorithm

### 2.1 Problem Formulation
In a group of $N$ people with multiple shared bills, the raw ledger forms a directed graph with up to $\binom{N}{2} = \frac{N(N-1)}{2}$ directed edges (transactions).

**Goal**: Minimize the total number of settlement transactions while **strictly preserving every individual's net balance**.

### 2.2 Greedy Max-Creditor / Max-Debtor Matching

#### Mathematical Invariant
Let $B_i$ be the net balance of user $i$:
$$B_i = \text{Total Paid by } i - \text{Total Share Owed by } i + \text{Settlements Paid} - \text{Settlements Received}$$
In a closed ledger, money is conserved:
$$\sum_{i=1}^{N} B_i = 0$$

#### Algorithm Steps
1. Filter out all members with $B_i = 0$ (already settled).
2. Partition the remaining members into:
   - **Creditors** $C = \{ (u, B_u) \mid B_u > 0 \}$
   - **Debtors** $D = \{ (v, |B_v|) \mid B_v < 0 \}$
3. While $C \ne \emptyset$ and $D \ne \emptyset$:
   - Select maximum creditor $c = \max_{(u, a) \in C} a$
   - Select maximum debtor $d = \max_{(v, b) \in D} b$
   - Settle amount $m = \min(a, b)$
   - Record transaction: `debtor` $v \xrightarrow{m}$ `creditor` $u$
   - Update $a \leftarrow a - m$ and $b \leftarrow b - m$
   - If $a = 0$, remove $c$ from $C$; else retain updated $a$.
   - If $b = 0$, remove $d$ from $D$; else retain updated $b$.

### 2.3 Worked Example: 4-Person Vacation Ledger

Suppose 4 friends have the following raw debts from a weekend trip:
- Rahul paid for Villa: Priya owes ₹300, Amit owes ₹300, Sneha owes ₹300.
- Priya paid for Dinner: Rahul owes ₹100, Amit owes ₹100, Sneha owes ₹100.
- Amit paid for Car: Rahul owes ₹150, Priya owes ₹150, Sneha owes ₹150.

#### Step 1: Calculate Net Balances
- **Rahul**: Paid ₹900, Owed (₹100 + ₹150) = ₹250 $\implies B_{\text{Rahul}} = +650$
- **Priya**: Paid ₹300, Owed (₹300 + ₹150) = ₹450 $\implies B_{\text{Priya}} = -150$
- **Amit**: Paid ₹450, Owed (₹300 + ₹100) = ₹400 $\implies B_{\text{Amit}} = +50$
- **Sneha**: Paid ₹0, Owed (₹300 + ₹100 + ₹150) = ₹550 $\implies B_{\text{Sneha}} = -550$

Check conservation: $+650 - 150 + 50 - 550 = 0$. Valid.

#### Step 2: Partition into Creditors and Debtors
- **Creditors**: $\{ \text{Rahul: } 650, \text{Amit: } 50 \}$
- **Debtors**: $\{ \text{Sneha: } 550, \text{Priya: } 150 \}$

#### Step 3: Greedy Iterations
1. **Iteration 1**:
   - Max Creditor = Rahul (650), Max Debtor = Sneha (550).
   - Transfer: $\min(650, 550) = 550$.
   - **Transaction 1**: **Sneha pays Rahul ₹550**.
   - Sneha remaining: 0 (Removed).
   - Rahul remaining: $650 - 550 = 100$.

2. **Iteration 2**:
   - Max Creditor = Rahul (100), Max Debtor = Priya (150).
   - Transfer: $\min(100, 150) = 100$.
   - **Transaction 2**: **Priya pays Rahul ₹100**.
   - Rahul remaining: 0 (Removed).
   - Priya remaining: $150 - 100 = 50$.

3. **Iteration 3**:
   - Max Creditor = Amit (50), Max Debtor = Priya (50).
   - Transfer: $\min(50, 50) = 50$.
   - **Transaction 3**: **Priya pays Amit ₹50**.
   - Priya remaining: 0 (Removed).
   - Amit remaining: 0 (Removed).

#### Result Comparison
- **Without simplification**: Up to 6 pairwise transactions.
- **With SplitSmart simplification**: Exactly **3 transactions**, completely clearing all debts.

```mermaid
graph LR
    subgraph Simplified ["Simplified Transactions (3 transfers)"]
        Sneha["Sneha (Debtor)"] -- "₹550" --> Rahul["Rahul (Creditor)"]
        Priya["Priya (Debtor)"] -- "₹100" --> Rahul
        Priya -- "₹50" --> Amit["Amit (Creditor)"]
    end
```

---

## 3. Complexity & Invariant Analysis

### 3.1 Theorem: Maximum Transactions Bound
**Theorem**: The greedy max-creditor/max-debtor matching algorithm always terminates in at most $N - 1$ transactions, where $N$ is the number of participants with non-zero balances.

**Proof**:
At each step, we match a creditor of balance $a$ and a debtor of balance $b$ with transfer $m = \min(a, b)$.
- If $a = b$, both the creditor and debtor are eliminated (2 participants resolved in 1 transaction).
- If $a \ne b$, at least one participant is eliminated (1 participant resolved).
In the worst case where no balances match, each transaction eliminates at least 1 participant. After $N - 2$ transactions, exactly 2 participants remain whose balances must be equal and opposite ($B_1 + B_2 = 0$). The final transaction eliminates both.
Hence, the algorithm executes at most $(N - 2) + 1 = N - 1$ transactions. $\blacksquare$

### 3.2 Computational Complexity
- **Time Complexity**:
  - Partitioning balances: $O(N)$
  - At each iteration (at most $N - 1$ iterations), finding max takes $O(\log N)$ with heaps, or $O(N \log N)$ total.
  - For typical real-world groups ($N \le 50$), runtime is under $0.1\text{ ms}$.
- **Space Complexity**: $O(N)$ to store creditor and debtor priority lists.

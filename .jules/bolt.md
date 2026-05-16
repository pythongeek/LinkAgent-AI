## 2024-05-16 - Parallelizing independent database queries in Dashboard Router
**Learning:** The `overview` query in `api/routers/dashboard-router.ts` sequentially awaits 7 independent database queries (and 1 API call to `ComplianceEngine.getDailyStats`), creating an O(N) network latency multiplier. This codebase-specific pattern of grouping separate aggregations sequentially causes massive performance bottlenecks.
**Action:** Always wrap independent data fetching calls in `Promise.all()` to fetch data concurrently instead of sequentially.

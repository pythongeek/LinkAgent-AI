## 2024-05-24 - Optimizing Sequential Database Queries
**Learning:** In the backend `ComplianceEngine` service, multiple independent database queries (`todayPosts`, `todayLikes`, `todayComments`) were awaited sequentially, which needlessly accumulates network/database latency.
**Action:** Use `Promise.all` to batch independent asynchronous database queries to execute them concurrently, reducing total execution latency.

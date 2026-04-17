
## YYYY-MM-DD - Batching DB inserts and Parallelizing Network Requests
**Learning:** Sequential await calls inside `for` loops in services like `TrendMonitorService` cause execution latency and N+1 query issues.
**Action:** Always aggregate database insertions into an array and use `prisma.model.createMany`, and parallelize external data fetching (like `TrendAnalyzer.calculateOpportunityScore`) using `Promise.all`.

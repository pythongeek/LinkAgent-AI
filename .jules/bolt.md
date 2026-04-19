## 2025-04-19 - Parallelize independent LLM requests in background tasks
**Learning:** Sequential independent LLM requests in background jobs (like `ProfileWatchdogService` and `ProfileAuditor`) create severe latency bottlenecks.
**Action:** Always parallelize independent asynchronous tasks using `Promise.all()` to reduce total execution latency.
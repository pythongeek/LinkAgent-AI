## 2026-05-12 - Parallelize LLM API Calls
**Learning:** Sequential LLM calls in services like ProfileAuditor create major latency bottlenecks.
**Action:** Always use Promise.all() to execute independent API or LLM tasks concurrently.

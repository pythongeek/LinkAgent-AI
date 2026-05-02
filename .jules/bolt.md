## 2025-02-20 - Parallelize LLM Calls in ProfileAuditor
**Learning:** Six sequential LLM/API calls in `ProfileAuditor.audit` caused significant latency. We observed that backend services often sequentially await independent external tasks instead of using Promise.all().
**Action:** Always group independent asynchronous tasks (like LLM analyses or external requests) into `Promise.all()` to execute concurrently and drastically reduce total execution latency.

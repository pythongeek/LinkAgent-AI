## 2024-04-25 - Parallelize Independent LLM Agent Calls
**Learning:** Independent LLM agents in backend services (like Phase 2 & 3 in content generation) should be run concurrently using `Promise.all()` instead of sequentially awaiting them to significantly reduce total execution latency.
**Action:** Always group independent async operations (especially LLM network calls) into a `Promise.all()` to optimize performance.

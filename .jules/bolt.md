## 2025-05-10 - Independent Service Operations
**Learning:** Independent, LLM-heavy operations (like outdated content checks, trend checks, and top creator comparisons) in auditing services often default to sequential execution, causing unnecessary latency bottlenecks.
**Action:** When multiple independent asynchronous tasks exist within a single service method (e.g., `ProfileWatchdogService`), use `Promise.all()` to execute them concurrently.

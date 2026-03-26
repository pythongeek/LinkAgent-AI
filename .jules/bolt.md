## 2025-03-26 - Parallelizing LLM Calls
**Learning:** Backend services (e.g., `ProfileWatchdogService`, `ProfileAuditor`, `CompetitorAnalyzer`) execute independent asynchronous tasks (like LLM analyses or API requests) sequentially using `await`, resulting in significant, cumulative total execution latency due to slow API response times.
**Action:** Always group independent, non-dependent asynchronous tasks in backend services and execute them concurrently using `Promise.all()` to dramatically reduce the overall execution time.

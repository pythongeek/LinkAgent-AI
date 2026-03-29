## 2024-05-28 - Parallelizing LLM Operations
**Learning:** In complex backend services that make multiple sequential LLM/API calls (like in `ProfileAuditor`, `ProfileWatchdogService`, and `CompetitorAnalyzer`), total response latency increases linearly with each sequential `await` since network I/O bounds these operations.
**Action:** Always identify which asynchronous LLM/API calls are independent and execute them concurrently using `Promise.all()` to significantly reduce the overall response latency without sacrificing logic correctness.

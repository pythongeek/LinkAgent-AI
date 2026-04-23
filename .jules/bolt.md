## 2026-04-23 - Optimize async LLM analyses with Promise.all
**Learning:** Backend services like ProfileAuditor and CompetitorAnalyzer executing multiple independent, expensive LLM analyses sequentially via `await` causes unnecessary compounding execution latency.
**Action:** Use `Promise.all()` to group non-dependent asynchronous operations, ensuring only dependent tasks like generating suggestions wait for prior results.


## 2024-03-27 - Parallelizing Independent Service Layer Operations
**Learning:** Found multiple backend services (`ProfileAuditor`, `CompetitorAnalyzer`, `ProfileWatchdog`, `TrendAnalyzer`) sequentially executing independent LLM/API requests via `await`. Since these requests don't rely on each other's outputs, their sequential nature creates an artificial bottleneck, compounding latency significantly.
**Action:** When working in service methods with multiple independent async tasks (especially high-latency operations like LLM generation or external API calls), group them into `Promise.all()` to execute concurrently. Always check if tasks are truly independent before defaulting to sequential `await`.

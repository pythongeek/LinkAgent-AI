## 2024-04-05 - Concurrent Backend Service Tasks
**Learning:** Sequential await calls for LLM and external API requests inside the backend services (like `ProfileAuditor`, `ProfileWatchdogService`, and `CompetitorAnalyzer`) cause a huge latency bottleneck since they don't depend on each other.
**Action:** When working on backend services involving multiple independent AI analyses or API calls, always identify opportunities to parallelize them using `Promise.all()` to drastically reduce total execution time.


## 2025-02-19 - Concurrent LLM Queries in Multi-Agent Services
**Learning:** In backend services orchestrating multiple LLM analyses (e.g., `ProfileAuditor`, `CompetitorAnalyzer`), querying the LLM synchronously via sequential `await` calls drastically inflates total execution latency since each API call is independent.
**Action:** Always identify independent external API/LLM calls within agent orchestrations and execute them concurrently using `Promise.all()` to minimize response time.

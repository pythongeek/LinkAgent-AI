
## 2025-03-18 - Replacing Sequential LLM Requests with Promise.all
**Learning:** Found multiple backend services (`profileAuditor.ts`, `profileWatchdog.ts`) performing independent asynchronous LLM operations (analyzing headline, about section, identifying gaps, checking trends, etc.) using sequential `await` calls. Since each call hits the Google Gemini API independently, their latencies sum up sequentially, heavily impacting total response time.
**Action:** Always inspect sequential asynchronous calls inside core execution paths (like data collection/analysis functions) to ensure independent tasks are dispatched simultaneously using `Promise.all()`, which bounds total execution time to the maximum latency among the concurrent calls rather than their sum.

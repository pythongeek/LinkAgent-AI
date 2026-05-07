## 2024-05-08 - Parallelize Independent LLM Calls in ProfileAuditor
**Learning:** Sequential awaits on external API and LLM calls in service methods like `ProfileAuditor.audit()` drastically increase total latency. Since many analyses (headline, about, banner, gaps, trends, top creators) do not depend on each other, they should be fired concurrently.
**Action:** Always inspect sequential `await` statements in aggregator methods and use `Promise.all` for tasks that are independent, ensuring dependent tasks run only after required data is resolved.

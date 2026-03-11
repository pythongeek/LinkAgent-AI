## 2025-03-11 - LLM Call Parallelization in Backend Services
**Learning:** Sequential execution of independent LLM calls (e.g., using Google Generative AI in the `ProfileAuditor` service) introduces severe performance bottlenecks and latency. This codebase's architecture frequently involves multiple independent LLM analyses (headline, about section, banner, gaps, trends) within a single request.
**Action:** Always group independent asynchronous tasks (like LLM analyses or API requests) using `Promise.all()` to execute them concurrently, significantly reducing total execution time.

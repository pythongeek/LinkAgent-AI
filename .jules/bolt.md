## 2024-04-04 - Concurrent execution of LLM tasks in backend services
**Learning:** Sequential `await` calls for independent LLM operations in backend services (like `ProfileAuditor` executing `analyzeHeadline`, `analyzeAbout`, etc., one after another) create significant performance bottlenecks and increase total execution latency unnecessarily.
**Action:** Always identify independent asynchronous tasks (especially LLM analyses or external API requests) within backend services and execute them concurrently using `Promise.all()` to minimize total request duration.

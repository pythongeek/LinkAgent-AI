## 2024-05-24 - Parallelizing Independent Asynchronous Operations
**Learning:** Sequential `await` calls for independent operations (like multiple LLM or API requests) create a significant performance bottleneck.
**Action:** Always identify independent async operations and group them using `Promise.all()` to execute concurrently and reduce total latency.

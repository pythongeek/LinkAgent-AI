## 2025-05-24 - Parallelize independent LLM requests in backend services
**Learning:** Independent asynchronous operations (like LLM analyses or API requests) in backend services were being executed sequentially, causing unnecessary latency delays where total execution time equals the sum of all individual request times.
**Action:** Always group independent asynchronous tasks (like multiple analysis functions) into `Promise.all()` to execute them concurrently, significantly reducing total latency to the duration of the longest single request.

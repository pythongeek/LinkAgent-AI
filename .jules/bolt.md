## 2024-05-11 - Parallelize Independent LLM API Calls in ProfileWatchdogService
**Learning:** Sequential execution of independent LLM API calls in ProfileWatchdogService creates a significant performance bottleneck due to waiting for network requests sequentially.
**Action:** Use `Promise.all` to run independent, non-dependent asynchronous tasks (like LLM analyses) concurrently to reduce total execution latency.

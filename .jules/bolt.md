## 2024-04-27 - Concurrent API Requests Optimization
**Learning:** Backend services making multiple independent LLM/API calls (like ProfileAuditor and ProfileWatchdog) were executing them sequentially using `await`, which artificially increases total latency to the sum of all response times.
**Action:** Use `Promise.all()` to execute independent external API calls concurrently to reduce total execution latency to that of the slowest single request.

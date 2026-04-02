## 2025-02-14 - Concurrent LLM Execution
**Learning:** In large analysis pipelines (like profile audits), running multiple independent LLM calls sequentially creates massive, compounding latency. Even though each call takes a few seconds, stringing 6-7 together makes the endpoint unreasonably slow for the end user.
**Action:** Use `Promise.all()` to execute independent agent analysis tasks concurrently whenever possible, ensuring that only dependent operations wait for resolution.

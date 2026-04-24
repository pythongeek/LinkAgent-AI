## 2024-05-14 - Concurrent API Calls in ProfileAuditor

**Learning:** When orchestrating multiple independent asynchronous API calls in a backend service, using sequential `await`s severely impacts performance due to cumulative network latencies.
**Action:** Use `Promise.all()` to execute independent asynchronous tasks concurrently whenever possible, reducing overall response time to the maximum of the individual latencies instead of the sum.

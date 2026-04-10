## 2026-04-10 - Parallelize LLM API Calls
**Learning:** Sequential LLM API calls in backend services (like ProfileAuditor and ProfileWatchdog) multiply latency linearly.
**Action:** Use Promise.all() to execute independent generative AI tasks concurrently. Be careful to group dependent tasks (like calculating scores that need analysis results) after their prerequisites have resolved.

## 2025-02-24 - Parallelize LLM API calls with Promise.all
**Learning:** Sequential await calls to independent downstream services (like LLM endpoints or APIs) block execution and unnecessarily increase total response latency. In `ProfileAuditor`, analyzing the headline, about section, banner, identifying gaps, and pulling trends were executed sequentially.
**Action:** When multiple independent asynchronous tasks exist, always use `Promise.all()` to run them concurrently. This reduces total latency from O(sum(T_i)) to O(max(T_i)).

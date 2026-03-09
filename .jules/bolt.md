## 2024-05-24 - [Parallelize Independent Service Checks]
**Learning:** Found independent asynchronous checks (e.g. LLM analyses or database calls) being `await`ed sequentially in `ProfileWatchdogService.auditUser`.
**Action:** Applied the codebase-specific optimization pattern of using `Promise.all` to run these checks concurrently (`checkOutdatedContent`, `checkIndustryTrends`, `compareWithTopCreators`). This reduces total latency and should be proactively looked for in other service classes that orchestrate multiple LLM or external calls.

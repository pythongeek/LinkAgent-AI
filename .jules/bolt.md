## 2025-02-12 - Service Layer Sequential Bottlenecks

**Learning:** The service layer in the backend has a significant latency bottleneck due to sequential `await` calls to external APIs and LLMs within orchestration methods (like `ProfileAuditor.audit` and `CompetitorAnalyzer.analyze`).
**Action:** When working in orchestration methods in this specific codebase, identify independent external calls and execute them concurrently using `Promise.all` to significantly reduce total response times, while being mindful to properly handle sequential dependencies (e.g. `brandScore` needing `headlineAnalysis` results).

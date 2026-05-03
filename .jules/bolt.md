## 2025-02-12 - Parallelize LLM API calls in CompetitorAnalyzer
**Learning:** In `backend/src/services/competitorAnalyzer.ts`, multiple independent LLM calls (`analyzeContentPatterns`, `identifyGaps`) were being awaited sequentially. The `findOpportunities` call depends on `gaps`, but `analyzeContentPatterns` and `identifyGaps` can be run in parallel, significantly reducing the overall latency of the `analyze` method.
**Action:** When making multiple independent AI generation requests within a single orchestrator function, use `Promise.all()` to run them concurrently.


## 2024-03-22 - Optimizing LLM Agent Pipelines
**Learning:** In multi-agent pipelines like `ContentGenerationService`, seemingly sequential LLM calls can often run in parallel or be eliminated entirely. E.g. `trendAgent` output was requested via expensive LLM call but never passed to the next stages.
**Action:** Audit agent dependencies mapping. Group independent agents (like SEO and Hooks which only depend on Phase 1 research) into `Promise.all` blocks. Also aggressively audit return variables to verify whether their output is actually used down the line to save LLM/API latency and costs.

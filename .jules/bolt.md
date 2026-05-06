
## 2024-05-24 - Parallelizing Independent LLM Phases
**Learning:** The content generation service executes several independent LLM agents sequentially (like SEO, Hook, Timing, and Engagement prediction), causing compounding latency.
**Action:** Group independent LLM agent calls that share the same prerequisite outputs into `Promise.all` batches to significantly reduce overall latency.

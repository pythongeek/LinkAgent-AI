## 2024-06-12 - Parallelizing AI Agent Workflows
**Learning:** Sequential LLM calls in service layers (like `contentGeneration.ts`) can create significant performance bottlenecks. Independent agent steps (e.g., SEO generation and hook generation, or final visualizations and timing calculations) do not need to block each other.
**Action:** When working with multiple LLM prompts in a workflow, always map out dependencies between steps and group independent calls using `Promise.all()` to minimize total execution latency.

## 2025-05-18 - Parallelizing AI API calls
**Learning:** Sequential `await` calls for independent Generative AI generations accumulate latency, causing significant delays. In this codebase, the ProfileAuditor specifically suffered from sequentially analyzing multiple sections.
**Action:** When working with LLM features that make multiple AI calls, identify independent requests and bundle them using `Promise.all` to significantly improve latency.

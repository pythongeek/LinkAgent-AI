## 2026-03-02 - [Optimize Trend Analyzer calls]
**Learning:** For fetching third-party external data in APIs, executing multiple independent network requests (like different Google Trends methods) sequentially is an anti-pattern that slows down the API unnecessarily. This can be optimized by fetching them concurrently.
**Action:** Use Promise.all to fetch them in parallel to boost speed.

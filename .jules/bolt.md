
## 2024-05-24 - Parallelize DB Queries in Compliance Check
**Learning:** Independent database count queries (like checking daily posts, likes, and comments limits) performed sequentially introduce unnecessary latency. They can be safely parallelized since they don't depend on each other.
**Action:** Always group independent database queries and execute them concurrently using `Promise.all()` to minimize total roundtrip latency.

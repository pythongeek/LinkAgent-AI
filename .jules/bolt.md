## 2026-05-15 - Parallelize independent DB queries in services
**Learning:** Sequential database queries for independent data points (e.g. todayPosts, todayLikes, todayComments) in validation services like ComplianceEngine block execution needlessly and compound latency.
**Action:** Always use Promise.all to fetch independent metrics or datasets concurrently to optimize for database and network latency.

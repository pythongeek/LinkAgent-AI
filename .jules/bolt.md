## 2024-05-24 - Batch insertions in TrendMonitorService
**Learning:** Generating topic alerts inside a nested loop for multiple users and topics using sequential `prisma.topicAlert.create` calls creates an O(N*M) N+1 query bottleneck.
**Action:** Consolidate data into an array and use `prisma.topicAlert.createMany` to perform bulk inserts outside the loop, significantly reducing database roundtrips.

## 2025-04-22 - Resolving N+1 Database Inserts
**Learning:** Using sequential `prisma.model.create()` within loops for bulk operations creates an N+1 performance bottleneck that drastically increases database latency as the loops grow.
**Action:** Always aggregate data into an array within loops and use `prisma.model.createMany({ data: [...] })` outside the loop to execute a single bulk insert query.

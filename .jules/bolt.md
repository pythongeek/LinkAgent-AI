## 2025-04-21 - N+1 Queries and Sequential Awaits
**Learning:** Performing multiple independent database inserts (`prisma.create`) or async tasks inside `for...of` loops severely impacts backend scalability and latency due to N+1 patterns and blocking execution.
**Action:** Always aggregate data array for `prisma.<model>.createMany()` outside of loops, and use `Promise.all()` to resolve independent asynchronous operations concurrently.

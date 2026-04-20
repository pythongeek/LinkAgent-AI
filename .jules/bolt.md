## 2024-05-24 - Prisma N+1 Bulk Insert and Concurrency in Backend Latency
**Learning:** In nested loops dealing with user and topic iterations, individually `await`ing `prisma.create` results in severe N+1 query performance degradation. Furthermore, sequential `await` of external API calls in loops compounds latency significantly.
**Action:** Always aggregate database creations into arrays and use `prisma.model.createMany()` outside of loops. Always leverage `Promise.all()` to execute independent asynchronous tasks concurrently rather than sequentially.

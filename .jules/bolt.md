## 2026-03-01 - Code Splitting Routes with React.lazy
**Learning:** In a typical React SPA without a framework like Next.js, importing all page components synchronously in `App.tsx` can lead to a very large main bundle.
**Action:** Use `React.lazy` and `Suspense` in the main router file to automatically split route components into separate chunks. This dramatically improves initial load time as users only download code for the page they're visiting.

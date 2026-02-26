## 2025-05-15 - Code Splitting with React.lazy
**Learning:** The application was loading all pages in the main bundle. Implementing `React.lazy` and `Suspense` significantly reduced the initial load size. `TrendExplorer` alone was ~400kB.
**Action:** Always check `App.tsx` or router configuration for code splitting opportunities in React apps. Ensure `Suspense` boundary is placed correctly (e.g. around `Outlet`).

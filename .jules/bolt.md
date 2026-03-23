## 2024-03-24 - React Router Code Splitting Optimization
**Learning:** React 19's lazy component loading significantly improves initial bundle size for large route components like TrendExplorer (which was contributing ~398KB out of the 982KB bundle). Wrapping `<Outlet />` with `<Suspense>` in the layout maintains the app shell and navigation while the chunk loads.
**Action:** Always use `React.lazy()` for main application routes in React apps to prevent monolithic JavaScript bundle sizes on the initial load.

# Bolt's Journal

## 2024-03-XX - [Initialization]
**Learning:** Journal initialized.
**Action:** Ready to document critical, codebase-specific performance learnings.

## 2024-06-XX - [SPA Code Splitting]
**Learning:** The entire application (all route components) was bundled into a single massive chunk (~982 kB minified), causing long initial load times due to synchronous imports in `src/App.tsx`.
**Action:** Implement route-based code splitting using `React.lazy()` for all page components and wrap `<Outlet />` in `src/layouts/DashboardLayout.tsx` with `<Suspense>`. This architecture-specific optimization reduced the main chunk to ~460 kB. Next time, always check Vite build output for chunk size warnings and implement code splitting early for SPAs with many distinct pages.
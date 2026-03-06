## 2026-03-06 - [App Bundle Size Optimization]
**Learning:** The main frontend bundle was unnecessarily large due to synchronous imports of all page components in `src/App.tsx`.
**Action:** Use `React.lazy` and `Suspense` for page-level components to implement code splitting and reduce initial load times.

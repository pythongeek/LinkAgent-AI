## 2024-03-14 - Redundant TooltipProviders
**Learning:** Radix UI's `TooltipProvider` can be placed once at the root layout (e.g., `DashboardLayout`) to provide context to all child tooltips. Adding duplicate `TooltipProvider`s inside child route components like `ContentHistory` is unnecessary when the app is already wrapped in one at a higher level layout.
**Action:** Always check parent layout files (e.g. `DashboardLayout`) to see if a global `TooltipProvider` already exists before adding local ones in specific pages.

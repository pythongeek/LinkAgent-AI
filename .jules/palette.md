## 2024-04-25 - Icon-only buttons accessibility pattern
**Learning:** Icon-only buttons lacking `aria-label` and `Tooltip` are a recurring accessibility/UX issue in the app (e.g. ContentHistory `ExternalLink` button, DashboardLayout `Menu` and `Bell` buttons).
**Action:** When identifying icon-only buttons, always wrap them in a `Tooltip` to provide visual context on hover, and add a descriptive `aria-label` to the button for screen reader support. Tooltip component exists in `src/components/ui/tooltip.tsx`.

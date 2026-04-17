## 2024-05-15 - Tooltips on Icon-Only Buttons
**Learning:** Found multiple icon-only buttons lacking `aria-label` or tooltips for screen readers and general accessibility/usability (e.g. `ExternalLink` in ContentHistory, `Menu` and `Bell` in DashboardLayout).
**Action:** When adding or auditing icon-only buttons, always ensure they are wrapped with `Tooltip` components and include `aria-label` on the trigger to meet accessibility standards.

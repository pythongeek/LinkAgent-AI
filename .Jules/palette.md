## 2025-02-05 - Accessibility for Icon-only Buttons
**Learning:** In the `DashboardLayout`, icon-only buttons (like the sidebar toggle and notifications) were missing `aria-label` attributes and tooltips, making them inaccessible to screen readers and potentially confusing for users who rely on visual cues.
**Action:** Always wrap icon-only buttons in a `Tooltip` component and ensure they have a descriptive `aria-label`. This pattern should be applied consistently across the application for any action that is represented solely by an icon.

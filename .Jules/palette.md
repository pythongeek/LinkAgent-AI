## 2024-05-20 - Icon-Only Button Accessibility
**Learning:** In this design system, icon-only buttons require both an `aria-label` for screen readers and a `Tooltip` wrapper (using `asChild` on the trigger if wrapping a `Button`) to ensure accessibility for sighted users without breaking flex/grid layouts.
**Action:** Always wrap icon-only `<Button>`s in a `<Tooltip>` and add an `aria-label` attribute.

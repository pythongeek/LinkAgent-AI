
## 2025-02-27 - Accessible Icon-only Buttons
**Learning:** Icon-only buttons must include an `aria-label` and be wrapped in a `Tooltip` component (using `asChild` on the trigger if wrapping a `Button`) to ensure accessibility and prevent breaking flex/grid layouts.
**Action:** Always wrap icon-only buttons with tooltips and add accessible `aria-label` attributes.

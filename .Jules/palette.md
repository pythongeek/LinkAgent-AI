## 2025-02-09 - Accessible Icon-Only Buttons
**Learning:** Icon-only buttons without explicit labels (using `aria-label`) and visual tooltips represent an accessibility gap in the existing navigation and history screens.
**Action:** When adding icon-only buttons, consistently wrap them in `Tooltip` components with `asChild` on the `TooltipTrigger`, supply a clear `TooltipContent`, and include an `aria-label` attribute on the `Button` itself for screen-reader compatibility.

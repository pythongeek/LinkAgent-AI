## 2025-03-22 - Missing ARIA Labels on Icon-only Buttons
**Learning:** Found instances where icon-only buttons (`ExternalLink`, `Menu`, `Bell`) lacked tooltips and `aria-label`s, reducing accessibility. Radix-based UI libraries often require explicit `asChild` prop on `TooltipTrigger` when wrapping `Button` components to maintain styling and DOM hierarchy.
**Action:** Always wrap icon-only buttons in `Tooltip` + `TooltipTrigger asChild` and ensure `aria-label` is set directly on the `Button` for screen readers.

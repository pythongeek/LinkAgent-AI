## 2026-04-16 - Adding Tooltips to Global Navigation
**Learning:** Global navigation icon-only buttons lacked ARIA labels and tooltips, causing potential accessibility and usability issues. The Shadcn `Tooltip` component automatically provides an accessible tooltip with its nested `TooltipContent`.
**Action:** Ensure all icon-only action buttons are wrapped in tooltips and have appropriate `aria-label` attributes.

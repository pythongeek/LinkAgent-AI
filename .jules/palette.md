
## 2024-05-01 - Adding Tooltips and ARIA labels to Icon-Only Buttons
**Learning:** Icon-only buttons without an explicit accessible name can be confusing for screen reader users and those relying on text for context.
**Action:** Always wrap icon-only buttons in a Tooltip component with an accessible description, and provide an `aria-label` attribute on the button element itself for proper screen reader announcement.

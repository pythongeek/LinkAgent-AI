## 2024-05-14 - Tooltips on Icon Buttons
**Learning:** Icon-only buttons lack context and accessible names for both sighted users and screen-reader users. Without a tooltip, their exact function can be ambiguous.
**Action:** When creating or modifying icon-only buttons (`<Button size="icon">` or similar), always add an `aria-label` directly on the button and wrap it with a `Tooltip` to provide a visual label on hover.

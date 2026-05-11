## 2024-05-11 - Add ARIA labels and Tooltips to Dashboard Header Icons
**Learning:** In this design system, icon-only `<Button size="icon">` components do not enforce accessible names, leading to critical primary navigation elements (like sidebar toggles and notification bells) being invisible to screen readers and unclear to users without tooltips.
**Action:** Always wrap `size="icon"` buttons with `Tooltip` (using `TooltipTrigger asChild`) and explicitly provide an `aria-label` describing the action.

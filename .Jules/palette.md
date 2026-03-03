## 2025-03-03 - Added aria-labels and tooltips to icon-only buttons
**Learning:** Icon-only buttons (like `Plus`, `X`, `ExternalLink` icons) can be ambiguous to users and completely opaque to screen readers if they lack `aria-label` attributes. Using tooltips provides visual clarification on hover/focus, and `aria-label` handles the accessibility side.
**Action:** When adding icon-only buttons, always ensure they are wrapped in a tooltip component (e.g., from `shadcn/ui` with `TooltipTrigger asChild`) and have a descriptive `aria-label` attribute.

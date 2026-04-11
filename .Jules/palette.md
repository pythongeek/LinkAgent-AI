## 2024-05-17 - Accessible Icon Buttons
**Learning:** Icon-only buttons often lack context for screen readers and visual users. Just adding an `aria-label` handles screen readers but visual users may still be confused.
**Action:** Use Shadcn UI Tooltip component with `asChild` on the `TooltipTrigger` wrapping the button, and ensure the button has a descriptive `aria-label`. This satisfies both visual and non-visual accessibility needs without breaking existing DOM structures or Flexbox layouts.

## 2024-05-24 - Missing ARIA labels on Shadcn icon buttons
**Learning:** Shadcn UI icon-only buttons (`<Button size="icon">`) do not enforce or automatically inherit accessible names by default, leading to screen reader accessibility issues when used across the app.
**Action:** Always manually assign an `aria-label` to `<Button size="icon">` components to ensure accessibility.

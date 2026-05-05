## 2024-05-05 - Missing aria-labels on icon-only buttons
**Learning:** Found multiple instances where Shadcn UI `<Button size="icon">` components are used without `aria-label`s, rendering them inaccessible to screen readers. For example, the Menu and Notifications buttons in the dashboard layout, and the External Link button in the content history list.
**Action:** Always add `aria-label` or `title` to icon-only buttons to ensure they have an accessible name for screen readers.

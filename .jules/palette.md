## 2024-03-24 - Accessibility for Icon-only Buttons
**Learning:** Found multiple icon-only buttons (e.g., Menu, Notifications in DashboardLayout, ExternalLink in ContentHistory, Remove Expertise in PersonaCreate) lacking `aria-label` attributes. Screen readers rely on these labels to announce the button's purpose when there's no visible text.
**Action:** Always verify that icon-only `<Button size="icon">` and `<button>` elements have an `aria-label` attribute if they do not contain descriptive text. I will add tooltips where helpful for sighted users, and `aria-label`s for screen readers.

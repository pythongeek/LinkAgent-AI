## 2024-05-22 - Project Structure & Tech Stack
**Learning:** This project uses React + Vite with Shadcn UI components. Routing is handled by `react-router-dom` but some links were using `<a>` tags causing full reloads.
**Action:** Always import `Link` from `react-router-dom` for internal navigation.

## 2024-05-22 - Icon-Only Buttons
**Learning:** Icon-only buttons (like the one in Content History) often lack `aria-label` and tooltips, making them inaccessible and confusing.
**Action:** Always wrap icon-only buttons in a `Tooltip` and provide a descriptive `aria-label`.

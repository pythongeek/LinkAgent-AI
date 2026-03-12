## 2024-03-12 - Missing visual feedback on Clipboard copy

**Learning:** When using `navigator.clipboard.writeText`, users expect immediate feedback that the action was successful. Without it, they might click multiple times or wonder if the text was copied. The `ContentStudio.tsx` component implements a copy to clipboard without any visual feedback or toast notification.
**Action:** Always pair `navigator.clipboard.writeText` with visual state changes (like a Check icon instead of the regular icon) and toast notifications (`sonner`).

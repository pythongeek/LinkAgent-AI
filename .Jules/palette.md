## 2026-02-26 - Clipboard Interaction Feedback
**Learning:** Users often click "Copy" buttons and assume it worked, but without visual feedback, they feel uncertain.
**Action:** Always pair `navigator.clipboard.writeText` with a visual state change (e.g., checkmark icon) and a toast notification.

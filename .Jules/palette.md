## 2025-02-18 - Copy to Clipboard Feedback
**Learning:** Users lack confidence when copying content without explicit visual feedback. Adding a temporary "Copied!" state with a checkmark icon provides immediate assurance.
**Action:** Always pair `navigator.clipboard.writeText` with a visual state change (icon/text) that reverts after ~2s, in addition to toast notifications.

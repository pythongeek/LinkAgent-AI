## 2024-04-12 - Icon Button Tooltips Wait Times
**Learning:** React Strict Mode causes double rendering of tooltips in development; Playwright tests must use specific locators (e.g., `get_by_role('button', name='...').first`) to avoid duplicate element errors. Additionally, programmatic testing of hover tooltips requires explicit `page.wait_for_timeout()` calls to wait for the components to render.
**Action:** When testing tooltip or delay-rendered components, always ensure explicit timeouts are used so UI captures correctly snapshot the post-hover states.

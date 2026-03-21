from playwright.sync_api import sync_playwright
import time
import os

def test_tooltips():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(permissions=['clipboard-read', 'clipboard-write'])
        page = context.new_page()

        # Mock APIs to bypass backend
        page.route("**/api/auth/me", lambda route: route.fulfill(
            json={"user": {"id": "1", "name": "Test User", "email": "test@example.com"}}
        ))

        # We need mock content to test the ExternalLink button in ContentHistory
        page.route("**/api/content*", lambda route: route.fulfill(
            json={
                "contents": [
                    {
                        "id": "1",
                        "title": "Test Content",
                        "body": "This is a test body",
                        "contentType": "post",
                        "status": "published",
                        "engagementPrediction": 85,
                        "createdAt": "2023-01-01T00:00:00Z"
                    }
                ]
            }
        ))

        # 1. Login/Dashboard layout tooltips
        print("Navigating to dashboard...")
        page.goto("http://localhost:5173/dashboard")

        # Set auth token
        page.evaluate("localStorage.setItem('token', 'fake-token')")
        page.reload()
        page.wait_for_selector("text=Dashboard", state="visible")

        print("Testing Menu tooltip...")
        menu_button = page.get_by_role("button", name="Close sidebar")
        menu_button.hover()
        time.sleep(1) # Wait for Radix tooltip animation
        page.screenshot(path="menu_tooltip.png")

        print("Testing Notifications tooltip...")
        bell_button = page.get_by_role("button", name="View notifications")
        bell_button.hover()
        time.sleep(1)
        page.screenshot(path="bell_tooltip.png")

        # 2. ContentHistory tooltip
        print("Navigating to content history...")
        page.goto("http://localhost:5173/content/history")
        page.wait_for_selector("text=My Content", state="visible")
        page.wait_for_selector("text=Test Content", state="visible")

        print("Testing ExternalLink tooltip...")
        external_link_button = page.get_by_role("button", name="View original content")
        external_link_button.hover()
        time.sleep(1)
        page.screenshot(path="external_link_tooltip.png")

        browser.close()
        print("Test complete.")

if __name__ == "__main__":
    test_tooltips()

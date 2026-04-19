"""Quick test of Playwright-based Moodle access."""
import asyncio
import os
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from dotenv import load_dotenv

load_dotenv()

from agent.browser.moodle_browser import moodle_get_courses


async def main():
    username = os.getenv("THI_USERNAME")
    password = os.getenv("THI_PASSWORD")
    
    if not username or not password:
        print("[ERROR] Missing THI_USERNAME or THI_PASSWORD in .env")
        return

    try:
        courses = await moodle_get_courses(username, password, headless=False)
        if not courses:
            print("[INFO] No courses found for this user.")
            return
        print("\nMoodle Overview:")
        print("------------------------------")
        print(f"Enrolled Courses ({len(courses)}):")
        for c in courses:
            print(f" • {c['name']}")
        print("------------------------------")
        print("[SUCCESS] Moodle SSO login and course scrape completed.")
    except Exception as e:
        print(f"[FAIL] {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
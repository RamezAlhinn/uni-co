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
        print("❌ Missing THI_USERNAME or THI_PASSWORD in .env")
        return
    
    print(f"Testing Moodle with username: {username}")
    print("=" * 50)
    
    try:
        courses = await moodle_get_courses(username, password, headless=False)
        print(f"\n✅ SUCCESS! Found {len(courses)} courses:")
        for c in courses[:10]:
            print(f"   • {c['name']}")
        if len(courses) > 10:
            print(f"   ... and {len(courses) - 10} more")
    except Exception as e:
        print(f"\n❌ FAILED: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
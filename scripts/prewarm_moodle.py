#!/usr/bin/env python3
"""
Pre-warm script to authenticate with Moodle SSO before the agent runs.
This saves the Playwright session state to ~/.uni-co/moodle_state.json
so subsequent agent requests are faster (no SSO delay).

Usage:
    python scripts/prewarm_moodle.py

The script will:
1. Launch a headless Chromium browser
2. Navigate to Moodle and complete the SSO login
3. Save the authenticated session state

After running this, the agent's Moodle tools will be much faster.
"""

import asyncio
import os
import sys
from pathlib import Path

# Add agent to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from dotenv import load_dotenv
from agent.browser.moodle_browser import moodle_get_courses
from agent.credentials import thi_credentials


async def main():
    load_dotenv()
    
    print("🔐 Pre-warming Moodle SSO session...")
    print("   This will log in to Moodle and save the session state.")
    print()
    
    try:
        username, password = thi_credentials()
        print(f"   Using credentials for: {username}")
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
    
    print("   Launching browser...")
    
    try:
        # This will trigger SSO login and save the state
        courses = await moodle_get_courses(
            username, 
            password, 
            headless=True,  # Set to False to watch the login happen
            state_path=None  # Uses default ~/.uni-co/moodle_state.json
        )
        
        if isinstance(courses, dict) and "error" in courses:
            print(f"❌ SSO failed: {courses['error']}")
            sys.exit(1)
        
        print(f"✅ Successfully authenticated!")
        print(f"   Found {len(courses)} courses")
        print(f"   Session saved to: ~/.uni-co/moodle_state.json")
        print()
        print("   The agent will now use this cached session for fast responses.")
        
    except Exception as e:
        print(f"❌ Error during pre-warm: {e}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
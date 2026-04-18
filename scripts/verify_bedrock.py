"""
Verify Bedrock connectivity and the full agent tool surface.
Run with:  uv run python scripts/verify_bedrock.py
"""

import asyncio
import os
import sys

from dotenv import load_dotenv

load_dotenv()

print("=" * 55)
print("Uni-Co — Bedrock + tools verification")
print("=" * 55)


def _check_env():
    missing = [k for k in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_DEFAULT_REGION")
               if not os.environ.get(k)]
    if missing:
        print(f"❌ Missing env vars: {', '.join(missing)}")
        sys.exit(1)
    print(f"✅ AWS region:  {os.environ['AWS_DEFAULT_REGION']}")
    print(f"✅ Bedrock model: {os.environ.get('BEDROCK_MODEL', '(default)')}")


async def _run():
    _check_env()

    print("\n--- TEST 1: Bedrock ping ---")
    try:
        from agent.graph import build_agent
        from langchain_core.messages import HumanMessage
        agent = build_agent()
        result = await agent.ainvoke({"messages": [HumanMessage(content="Reply with exactly: pong")]})
        reply = result["messages"][-1].content
        if isinstance(reply, list):
            reply = " ".join(b.get("text", "") for b in reply if isinstance(b, dict))
        print(f"✅ Bedrock response: {reply.strip()[:80]}")
    except Exception as e:
        print(f"❌ Bedrock error: {e}")
        sys.exit(1)

    print("\n--- TEST 2: Neuland food tool ---")
    try:
        from agent.neuland import get_mensa_menu
        result = await get_mensa_menu.ainvoke({"day": None})
        count = len(result) if isinstance(result, list) else "?"
        print(f"✅ Mensa meals: {count} items")
    except Exception as e:
        print(f"❌ Neuland error: {e}")

    print("\n--- TEST 3: Neuland sports tool ---")
    try:
        from agent.neuland import get_university_sports
        result = await get_university_sports.ainvoke({})
        print(f"✅ Sports entries: {len(result)}")
        # Show first entry with email so we can see the HiTL target
        with_email = [s for s in result if s.get("email")]
        if with_email:
            s = with_email[0]
            print(f"   Sample: {s['title']} — email: {s['email']}")
    except Exception as e:
        print(f"❌ Sports error: {e}")

    print("\n--- TEST 4: Sports registration draft ---")
    try:
        from agent.sports_registration import draft_sports_registration_email
        draft = await draft_sports_registration_email.ainvoke({
            "sport_title": "Volleyball (Beginners)",
            "sport_email": "test@thi.de",
            "weekday": "Thursday",
            "start_time": "18:00",
            "end_time": "19:30",
            "location": "Sporthalle",
        })
        assert draft["status"] == "draft"
        assert "Volleyball" in draft["subject"]
        print(f"✅ Draft created — to: {draft['to']}, subject: {draft['subject']}")
        print(f"   From: {draft['from']}")
    except Exception as e:
        print(f"❌ Draft error: {e}")

    print("\n--- TEST 5: Full agent sports registration flow ---")
    try:
        result = await agent.ainvoke({
            "messages": [HumanMessage(
                content="I want to register for Volleyball. Use get_university_sports "
                        "to find it and then call draft_sports_registration_email for it. "
                        "Stop after drafting — do not send."
            )]
        })
        last = result["messages"][-1].content
        if isinstance(last, list):
            last = " ".join(b.get("text", "") for b in last if isinstance(b, dict))
        print(f"✅ Agent response (first 200 chars):\n   {last.strip()[:200]}")
    except Exception as e:
        print(f"❌ Agent flow error: {e}")

    print("\n" + "=" * 55)
    print("DONE")
    print("=" * 55)


if __name__ == "__main__":
    asyncio.run(_run())

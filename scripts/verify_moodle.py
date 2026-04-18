import httpx
import json
import os
from dotenv import load_dotenv

load_dotenv()

USERNAME = os.getenv("THI_USERNAME")
PASSWORD = os.getenv("THI_PASSWORD")

print(f"Testing with username: '{USERNAME}'")
print("="*50)

# TEST 1 — standard token endpoint
print("\nTEST 1: moodle_mobile_app token")
try:
    r = httpx.post(
        "https://moodle.thi.de/login/token.php",
        data={
            "username": USERNAME,
            "password": PASSWORD,
            "service": "moodle_mobile_app",
        },
        timeout=15,
    )
    print(f"Status: {r.status_code}")
    print(f"Response: {r.text[:300]}")
    data = r.json()
    if "token" in data:
        token = data["token"]
        print(f"\n✅ GOT TOKEN: {token[:20]}...")

        # TEST 2 — verify token works, get user info
        print("\nTEST 2: site info with token")
        r2 = httpx.get(
            "https://moodle.thi.de/webservice/rest/server.php",
            params={
                "wstoken": token,
                "wsfunction": "core_webservice_get_site_info",
                "moodlewsrestformat": "json",
            },
            timeout=15,
        )
        info = r2.json()
        print(f"Status: {r2.status_code}")
        if "userid" in info:
            print(f"✅ User ID: {info['userid']}")
            print(f"✅ Username: {info.get('username')}")
            print(f"✅ Full name: {info.get('fullname')}")
            user_id = info["userid"]

            # TEST 3 — get enrolled courses
            print("\nTEST 3: enrolled courses")
            r3 = httpx.get(
                "https://moodle.thi.de/webservice/rest/server.php",
                params={
                    "wstoken": token,
                    "wsfunction": "core_enrol_get_users_courses",
                    "moodlewsrestformat": "json",
                    "userid": user_id,
                },
                timeout=15,
            )
            courses = r3.json()
            if isinstance(courses, list):
                print(f"✅ {len(courses)} courses found")
                for c in courses[:5]:
                    print(f"   • {c.get('fullname', c.get('shortname', '?'))}")
            else:
                print(f"⚠️  Unexpected: {courses}")

            # TEST 4 — get upcoming assignments
            print("\nTEST 4: upcoming assignments")
            r4 = httpx.post(
                "https://moodle.thi.de/webservice/rest/server.php",
                params={
                    "wstoken": token,
                    "wsfunction": "mod_assign_get_assignments",
                    "moodlewsrestformat": "json",
                },
                timeout=15,
            )
            assigns = r4.json()
            if "courses" in assigns:
                total = sum(
                    len(c.get("assignments", []))
                    for c in assigns["courses"]
                )
                print(f"✅ {total} assignments found across courses")
            else:
                print(f"⚠️  Response: {json.dumps(assigns)[:200]}")
        else:
            print(f"⚠️  Token works but site info failed: {info}")
    else:
        print(f"\n❌ No token in response: {data}")
        print("\nTrying username variants...")

        # Try with @thi.de suffix
        for variant in [
            f"{USERNAME}@thi.de",
            USERNAME.upper() if USERNAME else "",
            USERNAME.split(".")[0] if USERNAME and "." in USERNAME else "",
        ]:
            if not variant:
                continue
            print(f"\n  Trying: '{variant}'")
            rv = httpx.post(
                "https://moodle.thi.de/login/token.php",
                data={
                    "username": variant,
                    "password": PASSWORD,
                    "service": "moodle_mobile_app",
                },
                timeout=10,
            )
            dv = rv.json()
            if "token" in dv:
                print(f"  ✅ Works with variant: '{variant}'")
                print(f"  Token: {dv['token'][:20]}...")
                break
            else:
                print(f"  ❌ {dv.get('error', dv)}")

except Exception as e:
    print(f"❌ ERROR: {e}")

print("\n" + "="*50)
print("DONE — paste full output")
print("="*50)

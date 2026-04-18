# verify2.py
import httpx
import json
import os
from dotenv import load_dotenv

load_dotenv()

THI_USERNAME = os.getenv("THI_USERNAME")
THI_PASSWORD = os.getenv("THI_PASSWORD")

# ─────────────────────────────────────────────
# TEST 1 — THI API (confirmed URL: zits_s_40_test)
# ─────────────────────────────────────────────
print("\n" + "="*50)
print("TEST 1: THI API — zits_s_40_test (confirmed live URL)")
print("="*50)
print(f"Using username: '{THI_USERNAME}'")
try:
    r = httpx.post(
        "https://hiplan.thi.de/webservice/zits_s_40_test/index.php",
        data={
            "service":  "session",
            "method":   "open",
            "format":   "json",
            "username": THI_USERNAME,
            "passwd":   THI_PASSWORD,
        },
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=10,
    )
    print(f"Status code: {r.status_code}")
    payload = r.json()
    print(f"Response: {payload}")
    if payload.get("status") == 0:
        token = payload["data"][0]
        print(f"✅ SUCCESS — session token: {token[:20]}...")

        # Quick follow-up: fetch timetable with this token
        print("\n  → Fetching timetable as proof...")
        r2 = httpx.post(
            "https://hiplan.thi.de/webservice/zits_s_40_test/index.php",
            data={
                "service": "thiapp/stpl",
                "format":  "json",
                "session": token,
            },
            timeout=10,
        )
        timetable = r2.json()
        if timetable.get("status") == 0:
            print(f"  ✅ Timetable works — {len(timetable.get('data', []))} entries")
        else:
            print(f"  ⚠️  Timetable response: {timetable}")
    else:
        print(f"❌ FAILED — status {payload.get('status')}: {payload.get('data')}")
        print("\n  Common fixes:")
        print("  • Username must be ONLY the part before @thi.de")
        print("  • Example: if email is max.mustermann@thi.de → username = max.mustermann")
        print("  • Password: same one you use on hiplan.thi.de in browser")
except Exception as e:
    print(f"❌ ERROR — {e}")

# ─────────────────────────────────────────────
# TEST 2 — Neuland food (corrected query)
# ─────────────────────────────────────────────
print("\n" + "="*50)
print("TEST 2: Neuland GraphQL — food (corrected)")
print("="*50)
try:
    # Schema from neuland.app-backend: food(locations: [LocationInput!]!)
    # Food { timestamp, meals: [Meal] }, Meal { name{de,en}, id, category, prices, allergens, flags }
    # Location enum: IngolstadtMensa | NeuburgMensa | Reimanns | Canisius
    q = """
    query FoodPlan($locations: [LocationInput!]!) {
      food(locations: $locations) {
        foodData {
          timestamp
          meals {
            name { de en }
            id
            category
            prices { student employee guest }
            allergens
            flags
          }
        }
        errors { location message }
      }
    }
    """
    r = httpx.post(
        "https://api.neuland.app/graphql",
        json={"query": q, "variables": {"locations": ["IngolstadtMensa"]}},
        timeout=10,
    )
    data = r.json()
    if "errors" in data:
        print(f"⚠️  Errors: {json.dumps(data['errors'], indent=2)}")
    else:
        food = data.get("data", {}).get("food", {})
        items = food.get("foodData", [])
        api_errors = food.get("errors", [])
        if api_errors:
            print(f"⚠️  API errors: {api_errors}")
        print(f"✅ SUCCESS — {len(items)} food days")
        for day in items[:2]:
            print(f"  Date: {day.get('timestamp')}")
            for meal in day.get("meals", [])[:3]:
                name = meal.get("name", {})
                print(f"    • [{meal.get('category')}] {name.get('de', name.get('en', '?'))}")
except Exception as e:
    print(f"❌ ERROR — {e}")

# ─────────────────────────────────────────────
# TEST 3 — Neuland sports (corrected query)
# ─────────────────────────────────────────────
print("\n" + "="*50)
print("TEST 3: Neuland GraphQL — sports (corrected)")
print("="*50)
try:
    q = """
    {
      universitySports {
        id
        title { de en }
        description { de en }
        campus
        location
        weekday
        startTime
        endTime
        requiresRegistration
        invitationLink
        eMail
        sportsCategory
      }
    }
    """
    r = httpx.post(
        "https://api.neuland.app/graphql",
        json={"query": q},
        timeout=10,
    )
    data = r.json()
    if "errors" in data:
        print(f"⚠️  Errors: {json.dumps(data['errors'], indent=2)}")
    else:
        sports = data.get("data", {}).get("universitySports", [])
        print(f"✅ SUCCESS — {len(sports)} sports entries")
        for s in sports[:3]:
            title = s.get("title", {})
            print(f"  • {title.get('de', title.get('en', '?'))} "
                  f"— {s.get('weekday')} "
                  f"{s.get('startTime')}–{s.get('endTime')}")
            if s.get("eMail"):
                print(f"    email: {s['eMail']}")
            if s.get("invitationLink"):
                print(f"    link: {s['invitationLink']}")
except Exception as e:
    print(f"❌ ERROR — {e}")

# ─────────────────────────────────────────────
# TEST 4 — Moodle WS token
# ─────────────────────────────────────────────
print("\n" + "="*50)
print("TEST 4: Moodle WS token")
print("="*50)
print(f"Using username: '{THI_USERNAME}'")
try:
    r = httpx.post(
        "https://moodle.thi.de/login/token.php",
        params={"service": "moodle_mobile_app"},
        data={
            "username": THI_USERNAME,
            "password": THI_PASSWORD,
        },
        timeout=10,
    )
    data = r.json()
    if "token" in data:
        print(f"✅ SUCCESS — wstoken: {data['token'][:20]}...")
    else:
        print(f"❌ FAILED — {data}")
except Exception as e:
    print(f"❌ ERROR — {e}")

print("\n" + "="*50)
print("DONE — paste full output")
print("="*50 + "\n")
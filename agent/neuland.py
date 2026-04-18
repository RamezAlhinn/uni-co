"""
Neuland GraphQL tools.

Public, no-auth data spine for the Phase 1 agent (see
THI_CoPilot_Feasibility_Report.md §4.4). Five read-only tools cover the
confirmed root queries on ``https://api.neuland.app/graphql``:

    food              → get_mensa_menu
    universitySports  → get_university_sports
    neulandEvents     → get_campus_events
    appAnnouncements  → get_announcements
    careerServiceEvents → get_career_events

Query strings are lifted verbatim from the report (live-introspected April
2026). Each response is re-shaped into a compact list-of-dicts that is
cheap for the LLM to reason over and serialises cleanly to JSON.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any

import httpx
from langchain_core.tools import tool

NEULAND_GQL_URL = "https://api.neuland.app/graphql"
NEULAND_USER_AGENT = "neuland.app-native/2.0.0 (+https://neuland.app)"
NEULAND_TIMEOUT_SECONDS = 15.0


class NeulandGraphQLError(RuntimeError):
    """Raised when the Neuland backend returns a transport or GraphQL error."""


# ---------------------------------------------------------------------------
# Transport
# ---------------------------------------------------------------------------

async def _gql(query: str, variables: dict[str, Any] | None = None) -> dict[str, Any]:
    """POST a GraphQL query to the Neuland backend and return ``data``."""
    payload: dict[str, Any] = {"query": query}
    if variables:
        payload["variables"] = variables

    async with httpx.AsyncClient(timeout=NEULAND_TIMEOUT_SECONDS) as client:
        response = await client.post(
            NEULAND_GQL_URL,
            json=payload,
            headers={
                "Content-Type": "application/json",
                "User-Agent": NEULAND_USER_AGENT,
            },
        )

    if response.status_code != 200:
        raise NeulandGraphQLError(
            f"Neuland GraphQL HTTP {response.status_code}: {response.text[:200]}"
        )

    body = response.json()
    errors = body.get("errors")
    if errors:
        raise NeulandGraphQLError(f"Neuland GraphQL errors: {errors}")

    data = body.get("data")
    if data is None:
        raise NeulandGraphQLError(f"Neuland GraphQL missing 'data': {body}")
    return data


def _pick_locale(value: Any, prefer: str = "en") -> str | None:
    """Collapse a ``{de, en}`` locale blob to a single string (en preferred)."""
    if value is None:
        return None
    if isinstance(value, str):
        return value.strip() or None
    if isinstance(value, dict):
        primary = value.get(prefer) or value.get("de") or value.get("en")
        if primary:
            return str(primary).strip() or None
    return None


# ---------------------------------------------------------------------------
# 1. Mensa
# ---------------------------------------------------------------------------

_FOOD_QUERY = """
query FoodPlan {
  food(locations: [IngolstadtMensa]) {
    foodData {
      timestamp
      meals {
        name { de en }
        prices { student employee guest }
        allergens
        flags
      }
    }
    errors { location message }
  }
}
"""


def _same_day(timestamp: str, target: date) -> bool:
    """True when a GraphQL ISO timestamp falls on ``target``."""
    try:
        parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    except ValueError:
        return False
    return parsed.date() == target


@tool
async def get_mensa_menu(day: str | None = None) -> list[dict[str, Any]]:
    """Return the THI Ingolstadt mensa menu.

    Args:
        day: Optional ISO date (``YYYY-MM-DD``). If omitted, returns every
            day currently published by the backend (typically the next
            1–5 weekdays).

    Each item::

        {
            "date": "2026-04-18",
            "meals": [
                {
                    "name": "Spaghetti Bolognese",
                    "prices": {"student": 2.95, "employee": 4.55, "guest": 6.10},
                    "flags": ["BIO"],
                    "allergens": ["A", "G"],
                },
                ...
            ],
        }
    """
    data = await _gql(_FOOD_QUERY)
    food = data.get("food") or {}

    # The backend returns a single merged object when one location is
    # requested, but historically has also returned a list of per-location
    # objects; handle both defensively.
    if isinstance(food, list):
        entries_source = [f for f in food if isinstance(f, dict)]
    elif isinstance(food, dict):
        entries_source = [food]
    else:
        entries_source = []

    target: date | None = None
    if day:
        try:
            target = date.fromisoformat(day)
        except ValueError as exc:
            raise ValueError(
                f"day must be an ISO date (YYYY-MM-DD); got {day!r}"
            ) from exc

    result: list[dict[str, Any]] = []
    for location in entries_source:
        for entry in location.get("foodData") or []:
            timestamp = entry.get("timestamp")
            if target and not (timestamp and _same_day(timestamp, target)):
                continue
            meals: list[dict[str, Any]] = []
            for meal in entry.get("meals") or []:
                meals.append(
                    {
                        "name": _pick_locale(meal.get("name")),
                        "prices": meal.get("prices") or {},
                        "flags": meal.get("flags") or [],
                        "allergens": meal.get("allergens") or [],
                    }
                )
            result.append({"date": (timestamp or "")[:10], "meals": meals})
    return result


# ---------------------------------------------------------------------------
# 2. University sports
# ---------------------------------------------------------------------------

_SPORTS_QUERY = """
query UniversitySports {
  universitySports {
    id
    title { de en }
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


@tool
async def get_university_sports() -> list[dict[str, Any]]:
    """Return the THI university sports schedule.

    Each item::

        {
            "id": "abc123",
            "title": "Volleyball (Beginners)",
            "campus": "Ingolstadt",
            "location": "Sporthalle",
            "weekday": "Thursday",
            "start": "18:00",
            "end": "19:30",
            "category": "Ball sports",
            "requires_registration": true,
            "invitation_link": "https://...",
            "email": "sports@thi.de"
        }
    """
    data = await _gql(_SPORTS_QUERY)
    items = data.get("universitySports") or []
    return [
        {
            "id": s.get("id"),
            "title": _pick_locale(s.get("title")),
            "campus": s.get("campus"),
            "location": s.get("location"),
            "weekday": s.get("weekday"),
            "start": s.get("startTime"),
            "end": s.get("endTime"),
            "category": s.get("sportsCategory"),
            "requires_registration": bool(s.get("requiresRegistration")),
            "invitation_link": s.get("invitationLink"),
            "email": s.get("eMail"),
        }
        for s in items
    ]


# ---------------------------------------------------------------------------
# 3. Campus / Neuland events
# ---------------------------------------------------------------------------

_CAMPUS_EVENTS_QUERY = """
query NeulandEvents {
  neulandEvents {
    id
    title { de en }
    description { de en }
    location
    startTime
    endTime
  }
}
"""


@tool
async def get_campus_events() -> list[dict[str, Any]]:
    """Return upcoming campus / Neuland events.

    Each item: ``{id, title, description, location, start, end}``.
    """
    data = await _gql(_CAMPUS_EVENTS_QUERY)
    items = data.get("neulandEvents") or []
    return [
        {
            "id": e.get("id"),
            "title": _pick_locale(e.get("title")),
            "description": _pick_locale(e.get("description")),
            "location": e.get("location"),
            "start": e.get("startTime"),
            "end": e.get("endTime"),
        }
        for e in items
    ]


# ---------------------------------------------------------------------------
# 4. App announcements
# ---------------------------------------------------------------------------

_ANNOUNCEMENTS_QUERY = """
query AppAnnouncements {
  appAnnouncements(active: true) {
    id
    title { de en }
    description { de en }
    startDateTime
    endDateTime
    priority
    url
    imageUrl
  }
}
"""


@tool
async def get_announcements() -> list[dict[str, Any]]:
    """Return active in-app announcements (sorted high-priority first)."""
    data = await _gql(_ANNOUNCEMENTS_QUERY)
    items = data.get("appAnnouncements") or []
    shaped = [
        {
            "id": a.get("id"),
            "title": _pick_locale(a.get("title")),
            "description": _pick_locale(a.get("description")),
            "priority": a.get("priority"),
            "start": a.get("startDateTime"),
            "end": a.get("endDateTime"),
            "url": a.get("url"),
            "image_url": a.get("imageUrl"),
        }
        for a in items
    ]
    shaped.sort(key=lambda x: (x.get("priority") or 0), reverse=True)
    return shaped


# ---------------------------------------------------------------------------
# 5. Career service events
# ---------------------------------------------------------------------------

_CAREER_EVENTS_QUERY = """
query CareerServiceEvents {
  careerServiceEvents {
    id
    title
    date
    url
  }
}
"""


@tool
async def get_career_events() -> list[dict[str, Any]]:
    """Return upcoming THI career-service events (career fairs, workshops)."""
    data = await _gql(_CAREER_EVENTS_QUERY)
    items = data.get("careerServiceEvents") or []
    return [
        {
            "id": e.get("id"),
            "title": e.get("title"),
            "date": e.get("date"),
            "url": e.get("url"),
        }
        for e in items
    ]


NEULAND_TOOLS = [
    get_mensa_menu,
    get_university_sports,
    get_campus_events,
    get_announcements,
    get_career_events,
]

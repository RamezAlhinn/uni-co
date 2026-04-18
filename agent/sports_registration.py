"""
Sports registration tool — the first write action in Uni-Co.

Flow:
  1. Agent calls draft_sports_registration_email(sport_title, sport_email, ...)
     → returns a pre-filled draft dict, does NOT send anything.
  2. The frontend renders the draft via the `confirmSportsEmail` HiTL tool
     and waits for user approval or edit.
  3. User approves → agent calls send_sports_registration_email(draft)
     → smtplib sends via smtp.office365.com:587 using THI credentials.

The two-step split is intentional: the LLM drafts, the human confirms,
smtplib sends. No email leaves without explicit user approval.
"""

from __future__ import annotations

import os
import smtplib
from email.mime.text import MIMEText
from typing import Any

from langchain_core.tools import tool

from .credentials import CredentialError, thi_credentials

SMTP_HOST = "smtp.office365.com"
SMTP_PORT = 587


@tool
def draft_sports_registration_email(
    sport_title: str,
    sport_email: str,
    weekday: str,
    start_time: str,
    end_time: str,
    location: str,
) -> dict[str, Any]:
    """Draft a registration email for a THI university sports activity.

    Does NOT send — returns a draft for the user to review and approve.
    Pass the returned draft to send_sports_registration_email after approval.

    Args:
        sport_title: Full title of the sport (e.g. "Volleyball (Beginners)").
        sport_email: The contact email from the Neuland sports listing.
        weekday: Day the sport runs (e.g. "Thursday").
        start_time: Start time string (e.g. "18:00").
        end_time: End time string (e.g. "19:30").
        location: Venue name.
    """
    try:
        username, _ = thi_credentials()
        sender = username if "@" in username else f"{username}@thi.de"
    except CredentialError:
        sender = "your-email@thi.de"

    subject = f"Registration request — {sport_title}"
    body = (
        f"Hello,\n\n"
        f"I would like to register for the following sports activity:\n\n"
        f"  Sport:    {sport_title}\n"
        f"  Day:      {weekday}\n"
        f"  Time:     {start_time}–{end_time}\n"
        f"  Location: {location}\n\n"
        f"Please let me know if there are any spots available and what "
        f"the next steps are.\n\n"
        f"Thank you,\n{sender.split('@')[0]}"
    )

    return {
        "to": sport_email,
        "from": sender,
        "subject": subject,
        "body": body,
        "sport_title": sport_title,
        "status": "draft",
    }


@tool
def send_sports_registration_email(
    to: str,
    from_address: str,
    subject: str,
    body: str,
) -> dict[str, str]:
    """Send the approved sports registration email via THI SMTP.

    Only call this after the user has reviewed and approved the draft
    returned by draft_sports_registration_email.

    Args:
        to: Recipient email address.
        from_address: Sender address (student's THI email).
        subject: Email subject line.
        body: Full email body text.
    """
    try:
        _, password = thi_credentials()
    except CredentialError as exc:
        return {"status": "error", "error": str(exc)}

    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = from_address
    msg["To"] = to

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.login(from_address, password)
            smtp.sendmail(from_address, [to], msg.as_string())
        return {"status": "sent", "to": to, "subject": subject}
    except smtplib.SMTPAuthenticationError:
        return {
            "status": "error",
            "error": (
                "SMTP authentication failed. THI may block direct SMTP login "
                "for accounts using SSO. Try generating an app password in "
                "your Microsoft account security settings."
            ),
        }
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "error": f"{type(exc).__name__}: {exc}"}


@tool
def confirm_sports_email(
    to: str,
    from_address: str,
    subject: str,
    body: str,
    sport_title: str,
) -> dict[str, str]:
    """Present the drafted sports registration email to the user for approval.

    CopilotKit intercepts this tool call and renders the EmailConfirmation
    component on the frontend. The agent must wait for the user response
    (approved=true/false) before deciding whether to call
    send_sports_registration_email.

    ALWAYS call this after draft_sports_registration_email. NEVER skip it.

    Args:
        to: Recipient address from the draft.
        from_address: Sender address from the draft.
        subject: Subject line from the draft.
        body: Email body from the draft (user may have edited it).
        sport_title: Name of the sport (shown in the UI card header).
    """
    # This return value is consumed by the HiTL interrupt — the real
    # response comes back from the frontend via CopilotKit.
    return {"status": "awaiting_user_confirmation"}


SPORTS_REGISTRATION_TOOLS = [
    draft_sports_registration_email,
    confirm_sports_email,
    send_sports_registration_email,
]

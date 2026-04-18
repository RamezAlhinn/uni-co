"""
Microsoft SSO login helper for all @thi.de web services.

Implements the flow from Section 4.9 of THI_CoPilot_Feasibility_Report.md.
A single reusable routine handles Moodle, OPAC, print.thi.de, the student
portal, and anything else behind `login.microsoftonline.com`.
"""

from __future__ import annotations

from playwright.async_api import Page, TimeoutError as PlaywrightTimeoutError

from .exceptions import SSOLoginError

MS_LOGIN_HOST = "login.microsoftonline.com"


def _normalize_username(username: str) -> str:
    """Accept either short form (`abc1234`) or full `@thi.de` address."""
    u = username.strip().lower()
    if "@" in u:
        return u
    return f"{u}@thi.de"


async def thi_sso_login(page: Page, username: str, password: str) -> None:
    """
    Complete the Microsoft SSO login flow used by all THI web services.

    Call this after navigating to any protected page that redirects to
    `login.microsoftonline.com`. The function returns once the browser is
    back on the origin service (no longer on the Microsoft host).

    Raises:
        SSOLoginError: on bad credentials, MFA challenge, or timeout.
    """
    full_user = _normalize_username(username)

    # Wait for the Microsoft login page. If we never get redirected, the
    # caller is already authenticated (probably via cached storage_state).
    try:
        await page.wait_for_url(f"**/{MS_LOGIN_HOST}/**", timeout=15_000)
    except PlaywrightTimeoutError:
        if MS_LOGIN_HOST not in page.url:
            return
        raise SSOLoginError(
            f"Timeout waiting for Microsoft login page (current URL: {page.url})"
        )

    # --- Step 1: email ---
    try:
        await page.wait_for_selector("input[type='email']", timeout=10_000)
        await page.fill("input[type='email']", full_user)
        await page.click("input[type='submit']")
    except PlaywrightTimeoutError as e:
        raise SSOLoginError(
            "Microsoft email input did not appear — login page structure "
            "may have changed"
        ) from e

    # Username error banner (e.g. "This username may be incorrect")
    try:
        err = await page.wait_for_selector(
            "#usernameError, .alert-error", timeout=2_000
        )
        msg = (await err.text_content() or "").strip()
        raise SSOLoginError(f"Invalid username: {msg or full_user!r}")
    except PlaywrightTimeoutError:
        pass  # no error banner — expected

    # --- Step 2: password ---
    try:
        await page.wait_for_selector("input[type='password']", timeout=10_000)
        await page.fill("input[type='password']", password)
        await page.click("input[type='submit']")
    except PlaywrightTimeoutError as e:
        raise SSOLoginError(
            "Microsoft password input did not appear — account may be "
            "federated to an unsupported identity provider"
        ) from e

    # Password error banner
    try:
        err = await page.wait_for_selector(
            "#passwordError, .alert-error", timeout=2_000
        )
        msg = (await err.text_content() or "").strip()
        raise SSOLoginError(f"Invalid password: {msg or '(no detail)'}")
    except PlaywrightTimeoutError:
        pass  # no error banner — expected

    # --- Step 3: MFA detection ---
    # If the URL contains kmsi/ProofUp or a "Verify your identity" control
    # appears, MFA is required and cannot be solved headlessly.
    try:
        await page.wait_for_load_state("domcontentloaded", timeout=5_000)
    except PlaywrightTimeoutError:
        pass

    url = page.url
    if "ProofUp" in url or "/mfa/" in url.lower():
        raise SSOLoginError(
            "MFA challenge detected — this account requires multi-factor "
            "authentication that cannot be solved by the automation."
        )
    mfa_locator = page.locator(
        "[data-event-name='Verify'], #idDiv_SAOTCS_Proofs, "
        "#idDiv_SAOTCC_Title_Container"
    )
    if await mfa_locator.count() > 0:
        raise SSOLoginError(
            "MFA challenge detected — pick a verification method manually, "
            "or disable MFA for this automation account."
        )

    # --- Step 4: "Stay signed in?" (KMSI) — click "No" ---
    try:
        await page.wait_for_selector("#idBtn_Back", timeout=5_000)
        await page.click("#idBtn_Back")
    except PlaywrightTimeoutError:
        pass  # prompt didn't appear — fine

    # --- Step 5: wait for redirect back to the origin service ---
    try:
        await page.wait_for_url(
            lambda u: MS_LOGIN_HOST not in u, timeout=15_000
        )
    except PlaywrightTimeoutError as e:
        raise SSOLoginError(
            f"Login did not redirect back to origin service within 15s "
            f"(still on {page.url})"
        ) from e

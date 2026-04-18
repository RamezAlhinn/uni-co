"""Exceptions raised by the browser automation package."""


class SSOLoginError(RuntimeError):
    """
    Raised when the Microsoft SSO login flow cannot complete automatically.

    Common causes:
      * Bad credentials (wrong username / wrong password)
      * MFA challenge (cannot be solved headlessly)
      * Timeout waiting for redirect back to the origin service
      * Unexpected page structure (Microsoft changed the login UI)
    """


class MoodleScrapeError(RuntimeError):
    """
    Raised when Moodle pages load but the expected DOM structure is missing.

    Usually caused by a Moodle theme upgrade that broke the selectors, or by
    the user lacking permission for the requested resource.
    """

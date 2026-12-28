"""
Behaviour that both frontends share today. Where they differ, override in
`old_fe.py` / `new_fe.py`; never add "try this, else that" chains here, because a
fallback hides the regression the test exists to find.
"""

from __future__ import annotations

from typing import List

from playwright.sync_api import Locator, Page

from core.profiles import FrontendProfile
from core.waits import track_api_calls, wait_for_idle_ui

SIGN_IN_PATH = "/auth/sign-in"
HOME_PATH = "/dashboards/analytics"


class FrontendApp:
    def __init__(self, page: Page, profile: FrontendProfile):
        self.page = page
        self.profile = profile
        track_api_calls(page)

    @property
    def key(self) -> str:
        return self.profile.key

    def url(self, path: str) -> str:
        return f"{self.profile.url}{path}"

    def open(self, path: str) -> None:
        self.page.goto(self.url(path), wait_until="domcontentloaded")
        wait_for_idle_ui(self.page)

    # -- Sign-in page -------------------------------------------------------

    @property
    def identifier_input(self) -> Locator:
        return self.page.locator('input[name="identifier"]')

    @property
    def password_input(self) -> Locator:
        return self.page.locator('input[name="password"]')

    @property
    def sign_in_button(self) -> Locator:
        return self.page.locator('form button[type="submit"]')

    @property
    def password_visibility_toggle(self) -> Locator:
        return self.page.get_by_role("button", name="Show password").or_(
            self.page.get_by_role("button", name="Hide password")
        )

    def open_sign_in(self, query: str = "") -> None:
        self.open(SIGN_IN_PATH + query)
        self.identifier_input.wait_for()

    def submit_sign_in(self, identifier: str, password: str) -> None:
        self.identifier_input.fill(identifier)
        self.password_input.fill(password)
        self.sign_in_button.click()

    def form_messages(self) -> List[str]:
        """Visible validation and error texts on the sign-in form, sorted."""
        texts = self.page.locator("form .invalid-feedback:visible, form .alert:visible").all_inner_texts()
        return sorted(t.strip() for t in texts if t.strip())

    def stored_access_token(self):
        return self.page.evaluate("() => sessionStorage.getItem('sec_access_token')")

    # -- Signed-in shell ----------------------------------------------------

    def open_from_menu(self, group: str, path: str) -> None:
        """Reach `path` by clicking the app's own menu. Implemented per frontend."""
        raise NotImplementedError(f"Declare the frontend (--fe old|new) to test menu navigation; got {self.key!r}.")

    def log_out(self) -> None:
        self.page.locator("#page-header-user-dropdown").click()
        self.page.locator(".profile-logout-item").click()

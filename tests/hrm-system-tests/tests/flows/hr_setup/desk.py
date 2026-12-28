"""
HR's desk: the few actions every setup screen is made of, done the way a person does them.

Every save waits for the server's answer and fails on anything but success, so a step
never passes on a form that only looked saved. Labels are matched exactly ("Location"
never picks "Working Location").
"""

from __future__ import annotations

import re
import warnings
from datetime import date
from typing import Any, Callable, Dict, Optional

from playwright.sync_api import Locator, Page, expect
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from adapters import FrontendApp
from core.api_client import BackendApiClient
from core.config import backup_account
from core.session import switch_account
from core.ui_helpers import search_and_wait
from core.waits import wait_for_idle_ui

MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]
OPEN_MODAL = ".modal.show"


def exact(text: str) -> re.Pattern:
    escaped = re.escape(text).replace("/", r"\/")  # Playwright writes it as /.../
    return re.compile(rf"^\s*{escaped}\s*\*?\s*$", re.I)


class Desk:
    def __init__(self, app: FrontendApp, api: BackendApiClient, org, may_use_backup: bool = False):
        self.app, self.api, self.org = app, api, org
        self.may_use_backup = may_use_backup  # HR only: an employee or signatory must stay themselves
        self.company_id = org.company["id"]
        self.state: Dict[str, Any] = {}  # what one step hands to the next

    @property
    def page(self) -> Page:
        return self.app.page

    # -- navigation ---------------------------------------------------------

    def open(self, route: str, heading: str) -> None:
        joiner = "&" if "?" in route else "?"
        path = f"/{route}{joiner}company={self.company_id}&company_id={self.company_id}"
        self.app.open(path)
        # the title is a page heading, or (newer frontend) a tab in the top bar
        title = self.page.get_by_role("heading", name=heading)
        tab = self.page.get_by_role("banner").get_by_role("link", name=heading)
        denied = self.page.get_by_text("Access Denied")
        if self.may_use_backup and backup_account()[0]:
            expect(title.or_(tab).or_(denied).first).to_be_visible(timeout=30000)  # the refusal renders late
            if denied.count():
                self._use_backup(route)
                self.app.open(path)
        expect(title.or_(tab).first).to_be_visible()
        wait_for_idle_ui(self.page)

    def _use_backup(self, route: str) -> None:
        username, password = backup_account()
        warnings.warn(f"/{route}: HR has no permission; carried on as {username}.", stacklevel=3)
        api = BackendApiClient(self.api.base_url, timeout=self.api.timeout)
        answer = api.stay_signed_in(username, password)
        assert answer.status_code == 200, f"Backup sign-in: HTTP {answer.status_code} {answer.text[:200]}"
        front = re.match(r"https?://[^/]+", self.page.url).group(0)
        switch_account(self.page, api.base_url, front, username, password)
        self.api, self.may_use_backup = api, False

    def sign_out(self) -> None:
        if self.page.locator(OPEN_MODAL).count():  # a failed step can leave a form open over the header
            self.page.reload()
            wait_for_idle_ui(self.page)
        self.app.log_out()
        expect(self.page).to_have_url(re.compile(r"/auth/"), timeout=30000)

    def button(self, name, scope: Optional[Locator] = None) -> Locator:
        pattern = name if isinstance(name, re.Pattern) else exact(name)
        return (scope or self.page).get_by_role("button", name=pattern).first

    def press(self, name: str) -> None:
        """Click a page button, opening the "More Actions" tray first when the button sits in it."""
        tray = self.page.locator("button.slide-dock-trigger[aria-expanded=false]")
        if tray.count() and not self._clickable(self.button(name)):
            tray.first.click()
        self.button(name).click()

    @staticmethod
    def _clickable(button: Locator) -> bool:
        try:
            button.click(trial=True, timeout=1500)
            return True
        except Exception:
            return False

    def tab(self, scope: Locator, name: str) -> None:
        starts = re.compile(rf"^\s*{re.escape(name)}", re.I)
        scope.get_by_role("button", name=starts).or_(scope.get_by_role("tab", name=starts)).first.click()

    def form(self, opener: str) -> Locator:
        """Click the button that opens a form and return the form."""
        self.press(opener)
        modal = self.page.locator(OPEN_MODAL).last
        expect(modal).to_be_visible()
        wait_for_idle_ui(self.page)
        return modal

    # -- fields -------------------------------------------------------------

    def _group(self, scope: Locator, label: str) -> Locator:
        found = scope.locator("label, .form-label").filter(has_text=exact(label))
        expect(found.first, f"No field labelled {label!r}").to_be_visible()
        return found.first.locator(
            # the nearest wrapper that holds a control: a label row with only a badge beside it is not the field
            "xpath=ancestor::div[(contains(@class,'mb-') or contains(@class,'form-group') or contains(@class,'col'))"
            " and (.//input[not(@type='hidden')] or .//textarea or .//select or .//button or .//*[@role='combobox']"
            " or .//*[contains(@class,'form-control')])][1]")

    def fill(self, scope: Locator, label: str, value: Any) -> None:
        box = self._group(scope, label).locator("input:not([type=hidden]):not([type=checkbox]), textarea").first
        box.fill(str(value))

    def value(self, scope: Locator, label: str) -> str:
        return self._group(scope, label).locator("input:not([type=hidden]), textarea").first.input_value()

    def tick(self, scope: Locator, label: str, on: bool = True) -> None:
        box = scope.locator("label").filter(has_text=exact(label)).first.locator(
            "xpath=ancestor::*[.//input[@type='checkbox']][1]").locator("input[type=checkbox]").first
        if box.is_checked() != on:
            box.click()
        expect(box).to_be_checked(checked=on)

    def choose(self, scope: Locator, label: str, option: str) -> None:
        """Pick from a native select, a searchable dropdown or a listbox."""
        group = self._group(scope, label)
        native = group.locator("select")
        if native.count():
            native.first.select_option(label=option)
            return
        trigger = group.locator("div.form-control, button, [role=combobox], .dropdown-toggle").first
        if option.lower() in (trigger.inner_text() or "").lower():
            return
        expect(trigger).not_to_have_class(re.compile(r"\bdisabled\b"))
        trigger.click()
        popup = self.page.locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, [role="listbox"]:visible').last
        expect(popup).to_be_visible()
        search = popup.locator("input:not([type=checkbox]):not([type=radio]):not([type=hidden]):visible")
        found = popup.get_by_text(option, exact=False).first
        search_and_wait(self.page, search.first, found, option)
        found.click()
        wait_for_idle_ui(self.page)  # dependent fields load their options

    def pick_date(self, scope: Locator, label: str, day: date) -> None:
        self._group(scope, label).locator("div.form-control").first.click()
        calendar = self.page.locator(".custom-calendar-popover").last
        expect(calendar).to_be_visible()
        calendar.locator(".year-dropdown-btn").click()
        calendar.locator(".year-dropdown-menu button", has_text=exact(str(day.year))).click()
        calendar.locator(".month-dropdown-btn").click()
        calendar.locator(".month-dropdown-menu button", has_text=exact(MONTHS[day.month - 1])).click()
        calendar.locator('.custom-calendar-day-btn:not([style*="opacity: 0.35"])', has_text=exact(str(day.day))).first.click()
        expect(self.page.locator(".custom-calendar-popover")).to_have_count(0)

    # -- saving and finding -------------------------------------------------

    def save(self, scope: Locator, button: str, url_part: str, methods=("POST", "PUT", "PATCH")) -> Dict[str, Any]:
        """Press the save button; the server must accept it and the form must close."""
        in_modal = "modal" in (scope.get_attribute("class") or "")
        with self.page.expect_response(lambda r: url_part in r.url and r.request.method in methods
                                       and r.status != 405,  # some screens try PUT, then PATCH
                                       timeout=45000) as answer:
            self.button(button, scope).click()
        resp = answer.value
        assert resp.ok, f"{button}: HTTP {resp.status} {resp.text()[:400]}"
        if in_modal:
            expect(self.page.locator(OPEN_MODAL)).to_have_count(0)
        wait_for_idle_ui(self.page)
        try:
            return resp.json()
        except Exception:
            return {}

    def search(self, text: str, url_part: str) -> None:
        """Type into the list's search box; a short list without one is left as it is."""
        boxes = self.page.get_by_placeholder(re.compile("search(?! by pages)", re.I)).locator("visible=true")
        if not boxes.count():
            return
        box = boxes.first
        if box.input_value() == text:
            return
        try:  # some lists filter what they already hold, so no request is made
            with self.page.expect_response(lambda r: url_part in r.url and r.request.method == "GET", timeout=8000):
                box.fill(text)
        except PlaywrightTimeout:
            pass
        wait_for_idle_ui(self.page)

    def row(self, text: str) -> Locator:
        row = self.page.locator("table:visible tbody tr").filter(has_text=text).first
        expect(row, f"No row shows {text!r}").to_be_visible()
        return row

    def _open_menu(self, text: str, entry: Locator) -> None:
        """Open the row's action menu; a list that redraws just then swallows the click, so try again."""
        button = self.row(text).locator("button, [role=button]").last
        for _ in range(3):
            wait_for_idle_ui(self.page)
            button.click()
            try:
                entry.first.wait_for(state="visible", timeout=5000)
                return
            except PlaywrightTimeout:
                continue
        expect(entry.first, f"The action menu of {text!r} did not open").to_be_visible()

    def row_action(self, text: str, action: str) -> None:
        """Open the row's action menu and pick an entry."""
        entry = self.page.get_by_role("button", name=exact(action)).or_(
            self.page.get_by_role("menuitem", name=exact(action))).or_(
            self.page.locator(".dropdown-menu.show").get_by_text(action, exact=True)).last
        self._open_menu(text, entry)
        entry.click()
        wait_for_idle_ui(self.page)

    def edit(self, text: str) -> Locator:
        """Open the edit form of a listed record: from the row menu, or from its details page."""
        direct = self.page.get_by_role("button", name=re.compile(r"^\s*Edit( \w+)?\s*$"))
        view = self.page.get_by_role("button", name=re.compile(r"^\s*View( Details)?\s*$"))
        self._open_menu(text, direct.or_(view))
        if direct.count():
            direct.last.click()
        else:  # this list only views; edit is under "Actions" on the details page
            view.last.click()
            expect(self.page.get_by_role("button", name=exact("Actions"))).to_be_visible()
            wait_for_idle_ui(self.page)
            self.press("Actions")
            self.page.locator(".dropdown-menu.show").get_by_text(re.compile(r"^\s*Edit")).first.click()
        modal = self.page.locator(OPEN_MODAL).last
        expect(modal).to_be_visible()
        wait_for_idle_ui(self.page)
        return modal


def find(api: BackendApiClient, url: str, match: Callable[[Dict[str, Any]], bool], **params) -> Optional[Dict[str, Any]]:
    """The first record of a list endpoint that matches, across pages."""
    page = 1
    while True:
        resp = api.get(url, params={**params, "page": page, "page_size": 100})
        assert resp.status_code == 200, f"{url}: HTTP {resp.status_code} {resp.text[:200]}"
        body = resp.json()
        rows = body.get("results", body.get("data", body)) if isinstance(body, dict) else body
        hit = next((r for r in rows if match(r)), None)
        if hit or not isinstance(body, dict) or not body.get("next"):
            return hit
        page += 1

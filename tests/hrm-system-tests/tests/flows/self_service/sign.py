"""
What a signatory does on a request's HR page: open the approval card, see which decisions are
offered to them, and take one. The card sits on the page or behind a "Signatory Approvals" button.
"""

from __future__ import annotations

import re
from typing import Any, Callable, Dict, List

from playwright.sync_api import Locator, expect

from core.people import ok
from core.waits import poll, wait_for_idle_ui

from ..hr_setup.desk import Desk, exact

DECISIONS = ("Approve", "Reject", "Override Approve", "Override Reject")
OPENER = "Signatory Approvals"
SUBMIT = re.compile(r"^\s*Submit( for Approval)?\s*$")  # the pages word it both ways


def card(desk: Desk) -> Locator:
    """The approval card, opened if it is behind its button."""
    opener = desk.page.get_by_role("button", name=re.compile(rf"^\s*{OPENER}\s*$"))
    layers = desk.page.locator("div.user-select-none").filter(has_text=re.compile(r"Layer \d"))
    expect(opener.or_(layers).first, "The page shows no approval card.").to_be_visible()  # after its data loads
    if opener.count() and not desk.page.locator(".modal.show").count():
        opener.first.click()
        expect(desk.page.locator(".modal.show").last).to_be_visible()
        wait_for_idle_ui(desk.page)
    modal = desk.page.locator(".modal.show")
    scope = modal.last if modal.count() else desk.page.locator("body")
    _expand(scope)
    return scope


def _expand(scope: Locator) -> None:
    """Each layer starts folded, with its buttons hidden."""
    headers = scope.locator("div.user-select-none").filter(has_text=re.compile(r"Layer \d"))
    expect(headers.first, "No approval layers are shown.").to_be_visible()
    for header in headers.all():
        body = header.locator("xpath=following-sibling::*[1]")
        if "show" not in (body.get_attribute("class") or "").split():
            header.click()
        expect(body).to_have_class(re.compile(r"\bshow\b"))


def offered(desk: Desk) -> List[str]:
    """The decisions the signed-in signatory is offered right now."""
    scope = card(desk)
    return [name for name in DECISIONS if scope.get_by_role("button", name=exact(name)).count()]


def decide(desk: Desk, decision: str, comment: str) -> Dict[str, Any]:
    """Take a decision on the card and confirm it; the server must accept it."""
    scope = card(desk)
    scope.get_by_role("button", name=exact(decision)).first.click()
    confirm = desk.page.locator(".modal.show").last
    expect(confirm.locator("input[type=text], textarea")).to_be_visible()
    confirm.locator("input[type=text], textarea").fill(comment)
    with desk.page.expect_response(lambda r: "/api/signatory/" in r.url and r.request.method == "POST",
                                   timeout=45000) as answer:
        confirm.get_by_role("button", name=exact(decision)).last.click()
    resp = answer.value
    assert resp.ok, f"{decision}: HTTP {resp.status} {resp.text()[:400]}"
    wait_for_idle_ui(desk.page)
    try:
        return resp.json()
    except Exception:
        return {}


def submit(desk: Desk, url_part: str = "/submit", check: bool = True):
    """The employee presses Submit on their draft, and confirms when asked."""
    with desk.page.expect_response(lambda r: url_part in r.url and r.request.method in ("POST", "PATCH", "PUT"),
                                   timeout=45000) as answer:
        desk.button(SUBMIT).click()
        asked = desk.page.locator(".modal.show").last
        yes = re.compile(r"^\s*(Submit|Confirm|Yes)")
        for _ in range(2):  # some pages ask twice
            try:
                asked.wait_for(state="visible", timeout=5000)
                title = asked.inner_text()
                desk.button(yes, asked).click()
                expect(desk.page.locator(".modal.show").filter(has_text=title)).to_have_count(0)
            except Exception:
                break  # nothing (more) to confirm
    resp = answer.value
    assert not check or resp.ok, f"Submit: HTTP {resp.status} {resp.text()[:400]}"
    wait_for_idle_ui(desk.page)
    return resp


def save_confirmed(desk: Desk, form: Locator, button: str, url_part: str) -> Dict[str, Any]:
    """Like Desk.save, for forms that ask "Confirm ...?" before sending."""
    with desk.page.expect_response(lambda r: url_part in r.url and r.request.method == "POST", timeout=45000) as answer:
        desk.button(button, form).click()
        confirm = desk.page.locator(".modal.show").filter(has_text=re.compile(r"Confirm "))
        try:
            confirm.last.wait_for(state="visible", timeout=4000)
            desk.button(button, confirm.last).click()
        except Exception:
            pass  # sent without asking
    resp = answer.value
    assert resp.ok, f"{button}: HTTP {resp.status} {resp.text()[:400]}"
    expect(desk.page.locator(".modal.show")).to_have_count(0)
    wait_for_idle_ui(desk.page)
    return resp.json()


def wait_for(read: Callable[[], Dict[str, Any]], field: str, value: str, timeout: int = 60) -> Dict[str, Any]:
    """The ERP reports a decision back to HRM in the background; wait until the record shows it."""
    seen: Dict[str, Any] = {}

    def done() -> bool:
        seen.clear()
        seen.update(read())
        return str(seen.get(field, "")).lower() == value.lower()
    poll(done, timeout=timeout, what=f"{field} to become {value}")
    return seen


def details(person, url: str) -> Dict[str, Any]:
    body = ok(person.api.get(url), f"Read {url}")
    nested = body.get("regularization_details") if isinstance(body, dict) else None
    return {**body, "status": nested.get("status")} if nested else body  # staging nests the request's status

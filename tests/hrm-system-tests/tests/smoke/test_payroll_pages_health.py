"""
Every payroll, loan and salary page on real data: each tab, then one detail page. Read-only, saves are blocked.

    python -m pytest tests/smoke/test_payroll_pages_health.py

A page fails when the server refuses or crashes on something it asked for, the screen throws an error,
shows a broken value (undefined, NaN, Invalid Date, [object Object]) or scrolls sideways.
"""

from __future__ import annotations

import os
import re

import pytest
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from core.test_meta import flow_case
from core.waits import track_api_calls, wait_for_idle_ui

from .test_all_pages import hr_browser, hrm_pages  # noqa: F401  (hr_browser is a fixture)

pytestmark = [pytest.mark.pages, pytest.mark.readonly]

PAGES = [p.values[0] for p in hrm_pages() if p.values[0].startswith(("payroll/", "loan/", "salary/"))]
TABS = ".page-content [role=tab]:visible, .page-content .nav-tabs .nav-link:visible"
BROKEN = re.compile(r"\bundefined\b|\bNaN\b|Invalid Date|\[object Object\]|Something Went Wrong")


def _listen(page, problems: list, ids: list) -> None:
    def response(resp):
        if "/api/" not in resp.url:
            return
        address = resp.url.split("/api/", 1)[1]
        if resp.status >= 400:
            try:
                said = resp.text()[:150]
            except Exception:  # the body is gone once the page moved on
                said = ""
            problems.append(f"HTTP {resp.status} /api/{address} {said}")
        elif address.startswith("service_payroll/") and "utils" not in address and resp.request.method == "GET":
            try:
                body = resp.json()
            except Exception:
                return
            rows = body.get("results") if isinstance(body, dict) else None
            if rows and isinstance(rows[0], dict) and isinstance(rows[0].get("id"), int):
                ids.append(rows[0]["id"])

    page.on("response", response)
    page.on("pageerror", lambda error: problems.append(f"Screen error: {str(error)[:200]}"))


def _look(page, where: str, problems: list) -> None:
    wait_for_idle_ui(page)
    text = page.locator(".page-content").first.inner_text() if page.locator(".page-content").count() else ""
    for found in sorted(set(BROKEN.findall(text))):
        line = next((row for row in text.splitlines() if found in row), "")
        problems.append(f"{where}: screen shows '{found}' in \"{line.strip()[:100]}\"")
    extra = page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    if extra > 2:
        problems.append(f"{where}: page scrolls sideways by {extra}px")


def _visit(page, where: str, problems: list) -> None:
    names = [" ".join(t.split()) for t in page.locator(TABS).all_inner_texts()]
    _look(page, where, problems)
    for index, name in enumerate(names):
        try:
            page.locator(TABS).nth(index).click(timeout=4000)
        except PlaywrightTimeout:
            continue
        _look(page, f"{where}, {name} tab", problems)


@flow_case(tc_id="UI-005", title="Payroll pages open cleanly on real data", layer="F", module="Smoke",
           submodule="Payroll page health", severity="Medium", description="Pages, tabs and one detail page",
           expected="No server error, screen error, broken value or sideways scroll")
@pytest.mark.parametrize("path", PAGES)
def test_payroll_page_is_healthy(hr_browser, frontend, path):  # noqa: F811
    page = hr_browser.new_page()
    track_api_calls(page)
    problems: list = []
    ids: list = []
    _listen(page, problems, ids)
    try:
        page.goto(f"{frontend.url}/{path}", wait_until="domcontentloaded")
        wait_for_idle_ui(page)
        if not page.url.split("?")[0].endswith(path):
            pytest.skip(f"Opens another page: {page.url}")
        _visit(page, path, problems)
        if ids:
            page.goto(f"{frontend.url}/{path}/{ids[0]}", wait_until="domcontentloaded")
            wait_for_idle_ui(page)
            # not every list has a detail page
            if "404" not in page.locator("body").inner_text()[:200]:
                _visit(page, f"{path}/{ids[0]}", problems)
                if path == "payroll/payroll-run-management":
                    page.goto(f"{frontend.url}/{path}/{ids[0]}/records", wait_until="domcontentloaded")
                    _visit(page, f"{path}/{ids[0]}/records", problems)
    finally:
        page.close()
    assert not problems, " | ".join(dict.fromkeys(problems))


@flow_case(tc_id="UI-006", title="Tax summary of a payroll run downloads", layer="F", module="Smoke",
           submodule="Payroll page health", severity="High", description="Tax Management, a run, Export",
           expected="The file downloads")
@pytest.mark.parametrize("choice", ["PDF (Summary Only)", "Excel (Summary Only)"])
def test_tax_summary_of_a_run_downloads(hr_browser, frontend, choice):  # noqa: F811
    page = hr_browser.new_page()
    track_api_calls(page)
    try:
        page.goto(f"{frontend.url}/payroll/tax-management", wait_until="domcontentloaded")
        wait_for_idle_ui(page)
        rows = page.locator(".page-content table tbody tr")
        if not rows.count():
            pytest.skip("Not verified: no payroll run in the tax summary list.")
        rows.first.locator("td").last.locator("button").first.click()
        page.get_by_text("View tax summary", exact=True).click()
        wait_for_idle_ui(page)
        dialog = page.locator(".modal.show")
        dialog.get_by_role("button", name="Export").click()
        # A PDF opens in a new tab and Excel downloads here, so the whole browser context is watched.
        with page.context.expect_event("response", lambda r: ("pdf-preview" if choice.startswith("PDF") else "export-payroll-run-summary") in r.url,
                                       timeout=90000) as answer:
            page.locator(".dropdown-menu.show .dropdown-item").filter(has_text=choice).click()
        status = answer.value.status
        try:
            said = "" if status < 400 else answer.value.text()[:250]
        except Exception:  # a download's body cannot always be read back
            said = ""
        wait_for_idle_ui(page)
        folder = os.getenv("FLOW_SHOTS")
        if folder:
            page.screenshot(path=f"{folder}/tax_export_{choice.split()[0]}.png")
        assert status < 400, f"HTTP {status}: {said}"
    finally:
        page.close()

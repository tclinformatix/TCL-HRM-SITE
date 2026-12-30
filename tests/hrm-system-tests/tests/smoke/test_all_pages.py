"""
Does every HRM page open? Read-only: every save the browser tries to send is blocked.

    python -m pytest -m "pages and readonly"

The list of pages is read from the frontend's own `src/app`, so a new page is checked without editing this
file. A page fails when it crashes, shows an error screen, sends HR back to sign-in, or one of its reads
is answered with 400, 404 or 5xx. A page the HR account may not open is skipped.

To check a frontend that is not deployed yet (a pull request), start it locally and set
FLOW_FRONTEND_URL to it and FLOW_BRIDGE_CORS=1: the shared backend does not accept a local address, so the
test passes its answers to the page itself.
"""

from __future__ import annotations

import os
import re
import warnings
from pathlib import Path

import pytest
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from core.config import FLOW_TESTS_ROOT, backup_account
from core.session import sign_in_context
from core.test_meta import flow_case
from core.waits import track_api_calls, wait_for_idle_ui
from tests.smoke.conftest import block_saves

pytestmark = [pytest.mark.pages, pytest.mark.readonly]

# FLOW_APP_DIR: read the page list from another checkout, such as the branch that is deployed
APP = Path(os.getenv("FLOW_APP_DIR") or FLOW_TESTS_ROOT.parents[1] / "src" / "app" / "(admin)")
# The areas the HRM backend serves. The other folders belong to the ERP.
AREAS = ("attendance", "business-company", "core-hr", "dashboards", "employees", "erp-signatory", "investment",
         "leave-management", "loan", "mess-fooding", "notifications", "offboarding", "payroll", "permissions",
         "profile", "salary", "salary-appraisal", "settings")
# The same rule the browser specs use, loaded as a function the page can run.
FILTER_LAYOUT = "() => { const module = {}; " + (Path(__file__).resolve().parents[3] / "hrm-shared/layout/filter_layout.js"
                                              ).read_text(encoding="utf-8") + "; return module.exports(); }"
BROKEN = re.compile(r"This page could not be found|Application error|Something went wrong|Unhandled Runtime Error")
DENIED = re.compile(r"Access Denied")


# app bugs already reported: the test passes again, and fails as a reminder, once one is fixed
KNOWN_DEFECTS = {
    "payroll/payroll-approval": "The page calls service_payroll/payroll-approval/, which the backend no longer has "
                                "(approvals moved to the ERP).",
    "payroll/payroll-signatory": "The page calls service_payroll/payroll-signatory-layers/, which the backend no "
                                 "longer has (approval layers moved to the ERP).",
}


def hrm_pages() -> list:
    """Every page with a fixed address (one that needs a record id cannot be opened blindly)."""
    found = {page.parent.relative_to(APP).as_posix() for page in APP.rglob("page.*")}
    paths = sorted(path for path in found if "[" not in path and path.split("/")[0] in AREAS)
    return [pytest.param(path, id=path, marks=[pytest.mark.xfail(strict=True, reason=KNOWN_DEFECTS[path])]
                         if path in KNOWN_DEFECTS else []) for path in paths]


def _signed_in_browser(browser, frontend, flow_config, account):
    context = browser.new_context(viewport={"width": flow_config.viewport_width,
                                            "height": flow_config.viewport_height})
    context.set_default_timeout(flow_config.timeout_ms)
    sign_in_context(context, flow_config.backend_url, frontend.url, *account)
    if os.getenv("FLOW_BRIDGE_CORS") == "1":

        def bridge(route, request):
            answer = route.fetch()
            route.fulfill(response=answer, headers={
                **answer.headers, "access-control-allow-origin": frontend.url,
                "access-control-allow-credentials": "true"})

        context.route(f"{flow_config.backend_url}/**", bridge)
    block_saves(context)  # added last, so it is asked first
    yield context
    context.close()


@pytest.fixture(scope="module")
def hr_browser(browser, frontend, flow_config, credentials):
    """One signed-in browser for all pages: a sign-in per page could lock the account."""
    yield from _signed_in_browser(browser, frontend, flow_config, credentials)


@pytest.fixture(scope="module")
def backup_browser(browser, frontend, flow_config):
    """Signed in only when HR is first refused a page."""
    yield from _signed_in_browser(browser, frontend, flow_config, backup_account())


@flow_case(tc_id="PAGE-001", title="Every HRM page opens", layer="BF", module="Smoke", submodule="Pages",
           severity="High", description="Each page is opened as HR and its requests are watched.",
           expected="No crash, no error screen, and no read answered with 400, 404 or 5xx.")
@pytest.mark.parametrize("path", hrm_pages())
def test_page_has_no_errors(hr_browser, frontend, path, request):
    if _check_page(hr_browser, frontend, path):
        return
    username = backup_account()[0]
    if username and _check_page(request.getfixturevalue("backup_browser"), frontend, path):
        warnings.warn(f"/{path}: HR has no permission; checked as {username}.", stacklevel=1)
        return
    pytest.skip("No account in .env has permission for this page.")


def _check_page(browser_context, frontend, path) -> bool:
    """Fails on a broken page. False when this account is refused it."""
    page = browser_context.new_page()
    failed: list = []
    crashed: list = []

    def watch(response):
        status = response.status
        if "/api/" in response.url and response.request.method == "GET" and (status in (400, 404) or status >= 500):
            failed.append(f"{status} {response.url.split('/api/', 1)[1]}")

    page.on("response", watch)
    page.on("pageerror", lambda error: crashed.append(str(error)[:200]))
    track_api_calls(page)  # before the page makes its first call
    try:
        page.goto(f"{frontend.url}/{path}", wait_until="domcontentloaded")
        wait_for_idle_ui(page)
        try:  # a refusal renders a while after the page has gone quiet: wait for it, or for real content
            page.get_by_text("Access Denied").or_(page.locator("table, .card-header")).locator("visible=true"
                                                                                               ).first.wait_for(timeout=12000)
        except PlaywrightTimeout:
            pass  # a page with neither: judged by what it shows now
        assert "/auth/" not in page.url, "HR was sent back to sign-in."
        text = page.locator("body").inner_text()
        if DENIED.search(text):
            return False
        broken = BROKEN.search(text)
        assert not broken, f"The page says {broken.group(0)!r}"
        assert text.strip(), "The page is blank."
        assert not crashed, f"Script error: {crashed[:2]}"
        assert not failed, f"Failed requests: {failed[:4]}"
        filters = page.locator(".card-header", has_text=re.compile(r"^\s*Filters"))
        if filters.count():
            # some pages start with the card open, where a click would close it
            if not filters.first.locator("xpath=..").locator(".card-body .row").first.is_visible():
                filters.first.click()
                page.wait_for_timeout(800)
            crooked = page.evaluate(FILTER_LAYOUT)
            assert not crooked, f"Filter layout: {crooked}"
        return True
    finally:
        page.close()

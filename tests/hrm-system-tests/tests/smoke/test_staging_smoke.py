"""
Is the deployed system working? A few minutes, safe on staging: it creates and changes nothing.

    python -m pytest -m "smoke and readonly"

The backend answers, HR can sign in on the screen, and the main page of each area opens with no error.
Every save the browser tries to send is blocked; only signing in reaches the server.
"""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from core.people import ok
from core.test_meta import flow_case
from core.waits import wait_for_idle_ui
from tests.api.helpers import company_id_of

pytestmark = [pytest.mark.smoke, pytest.mark.readonly]

PAGES = ("dashboards/workspace", "employees/employee-list", "attendance/record-attendance",
         "leave-management/my-leave-requests", "payroll/payroll-run-management", "salary/salary-grades",
         "loan/loan-management", "permissions/role-management")
LISTS = tuple(f"/api/service_payroll/{name}/fetch-all/" for name in (
    "salary-grades", "salary-structures", "allowance-types", "deduction-types", "bonus-types", "bonus-records"))
READS = ("/api/auth/get-user-details/", "/api/business_company/company/fetch-all/",
         "/api/service_permission/permission-check/version/")
BROKEN = re.compile(r"Access Denied|This page could not be found|Application error|Something went wrong|"
                    r"Unhandled Runtime Error")


def _case(n: int, title: str, expected: str):
    return flow_case(tc_id=f"SMK-{n:03d}", title=title, layer="BF", module="Smoke", submodule="Deployment",
                     severity="Critical", description=title, expected=expected)


@_case(1, "The backend is up", "HTTP 200 from the health check.")
def test_backend_is_up(anon_api):
    ok(anon_api.get("/api/auth/health/", auth=False), "Health check")


@_case(2, "The backend answers the main reads for HR", "HTTP 200 for each.")
@pytest.mark.parametrize("path", READS)
def test_main_reads(hr_api, path):
    ok(hr_api.get(path), path)


@_case(5, "The backend refuses these reads without sign-in", "HTTP 401 or 403 for each.")
@pytest.mark.parametrize("path", READS + LISTS)
def test_reads_need_sign_in(anon_api, path):
    status = anon_api.get(path, auth=False).status_code
    assert status in (401, 403), f"{path} answered HTTP {status} without sign-in."


@_case(6, "The payroll setup lists answer for HR", "HTTP 200 for each.")
@pytest.mark.parametrize("path", LISTS)
def test_payroll_lists(hr_api, path):
    company = company_id_of(hr_api)
    ok(hr_api.get(path, params={"company": company, "company_id": company, "page": 1, "page_size": 10}), path)


@_case(3, "HR signs in on the sign-in screen", "HR leaves the sign-in screen.")
def test_hr_signs_in(app, no_writes, credentials):
    app.open_sign_in()
    app.submit_sign_in(*credentials)
    expect(app.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)


@_case(4, "The main page of each area opens", "The page shows its content, with no error or failed request.")
@pytest.mark.parametrize("path", PAGES)
def test_page_opens(signed_in_app, no_writes, path):
    page = signed_in_app.page
    failed: list = []
    crashed: list = []
    page.on("response", lambda r: failed.append(f"{r.status} {r.url}") if "/api/" in r.url and r.status >= 400 else None)
    page.on("pageerror", lambda e: crashed.append(str(e)[:200]))
    signed_in_app.open(f"/{path}")
    wait_for_idle_ui(page)
    assert "/auth/" not in page.url, "HR was sent back to sign-in."
    found = BROKEN.search(page.locator("body").inner_text())
    assert not found, f"The page says {found.group(0)!r}"
    assert not crashed, f"Script error: {crashed[:2]}"
    assert not failed, f"Failed requests: {failed[:4]}"
    expect(page.locator("table, form, .card, canvas, h1, h2, h3, h4").first).to_be_visible()

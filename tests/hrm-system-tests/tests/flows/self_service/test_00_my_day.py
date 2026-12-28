"""An employee's own day, with no approval involved, so it needs no ERP:
sign in, profile, every "My ..." page, HR's pages stay closed, change the password, sign out."""

from __future__ import annotations

import os
import re
import secrets

import pytest
from playwright.sync_api import expect

from core.api_client import BackendApiClient
from core.waits import wait_for_idle_ui
from core.workspace import save_env

from .conftest import step
from .flow import EMPLOYEE_ACTIONS

# every screen an employee uses for themselves
OWN_PAGES = (
    "dashboards/my-attendance-report", "attendance/my-regularization-request",
    "leave-management/my-leave-requests", "leave-management/leave-balance", "leave-management/my-encashment-requests",
    "employees/working-location-transfer-requests", "offboarding/my-resignation-requests",
    "salary-appraisal/employee-salary-increment-request", "investment/my-investment-requests",
    "loan/my-loans", "loan/loan-calculator", "salary/my-advances", "salary/my-early-payouts", "notifications",
)
OWN_FEATURES = (
    "my-attendance-report", "attendance-regularization-request", "my-leave-requests", "leave-balance",
    "employee-encashment", "employee-working-location-transfer-request", "employee-resignation-request",
    "employee-salary-increment-request", "employee-investment-request", "my-loans", "loan-calculator",
    "my-advances", "my-early-payouts",
)
HR_PAGES = ("salary/salary-grades", "payroll/payroll-run-management", "loan/loan-management",
            "permissions/role-management")
HR_API = "/api/service_payroll/salary-grades/fetch-all/"


def _case(number: int, title: str, route: str, endpoint: str = ""):
    return step(f"ESS-DAY-{number:02d}", title, module="Self-service", route=f"/{route}", endpoint=endpoint)


@pytest.fixture(scope="class")
def me(people):
    person = people.self_service()
    people.grant(person.employee_id, OWN_FEATURES, EMPLOYEE_ACTIONS)
    return person


def _visit(desk, route: str) -> None:
    desk.app.open(f"/{route}?company={desk.company_id}&company_id={desk.company_id}")
    wait_for_idle_ui(desk.page)


def _sign_in(desk, employee_id: str, password: str) -> None:
    desk.app.open_sign_in()
    desk.app.submit_sign_in(employee_id, password)
    expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)


@pytest.mark.self_service
class TestMyDay:
    @_case(1, "The employee signs in on the sign-in screen", "auth/sign-in", "POST /api/auth/login/")
    def test_01_signs_in(self, screens, me):
        _sign_in(screens.signed_out(me), me.employee_id, me.password)

    @_case(2, "My profile shows the employee's own record", "profile",
           "GET /api/system_manager/common-properties/my-profile/")
    def test_02_profile(self, screens, me):
        desk = screens.open_desks["employee"]
        _visit(desk, "profile")
        expect(desk.page.get_by_text(me.employee_id).locator("visible=true").first).to_be_visible(timeout=30000)

    @_case(3, "Every own page opens: no refusal, no server error, no script error", "loan/my-loans")
    def test_03_own_pages(self, screens):
        desk, problems = screens.open_desks["employee"], []
        current = [""]
        desk.page.on("response", lambda r: r.status >= 500 and problems.append(f"{current[0]}: {r.status} {r.url}"))
        desk.page.on("pageerror", lambda e: problems.append(f"{current[0]}: {e}"))
        for route in OWN_PAGES:
            current[0] = route
            _visit(desk, route)
            if re.search(r"/auth/", desk.page.url):
                problems.append(f"{route}: sent back to sign-in")
                break
            if desk.page.get_by_text("Access Denied").locator("visible=true").count():
                problems.append(f"{route}: access denied")
        assert not problems, "\n".join(problems)

    @_case(4, "HR's pages and data stay closed to the employee", HR_PAGES[0], f"GET {HR_API}")
    def test_04_hr_pages_closed(self, screens, me, org):
        desk, opened = screens.open_desks["employee"], []
        for route in HR_PAGES:
            _visit(desk, route)
            try:
                expect(desk.page.get_by_text("Access Denied").first).to_be_visible(timeout=30000)
            except AssertionError:
                opened.append(route)
        assert not opened, f"A plain employee was not refused on: {opened}"
        assert me.api.get(HR_API, params={"company_id": org.company["id"]}).status_code == 403

    @_case(5, "The employee changes their password; only the new one signs in", "auth/change-password",
           "POST /api/auth/change-password/")
    def test_05_changes_password(self, screens, me, hr_api):
        desk, new = screens.open_desks["employee"], f"Sq!{secrets.token_urlsafe(12)}9b"
        desk.app.open("/auth/change-password")
        desk.page.get_by_placeholder("Enter your existing account password").fill(me.password)
        desk.page.get_by_placeholder("Create a new strong password").fill(new)
        desk.page.get_by_placeholder("Re-enter your new password to confirm").fill(new)
        with desk.page.expect_response(lambda r: "/change-password/" in r.url and r.request.method == "POST") as sent:
            desk.page.get_by_role("button", name="Update Password").click()
        assert sent.value.status == 200, f"HTTP {sent.value.status} {sent.value.text()[:300]}"
        client = BackendApiClient(hr_api.base_url, timeout=hr_api.timeout)
        assert client.login(me.employee_id, me.password).status_code != 200, "The old password still signs in."
        assert client.login(me.employee_id, new).status_code == 200, "The new password does not sign in."
        me.password = new
        if me.employee_id == os.getenv("FLOW_EMPLOYEE_USERNAME"):  # later flows and runs sign in with it
            save_env({"FLOW_EMPLOYEE_PASSWORD": new})

    @_case(99, "The employee signs in again, signs out, and a protected page asks to sign in", "auth/sign-in")
    def test_99_signs_out(self, screens, me):
        if "employee" not in screens.open_desks:
            pytest.skip("The employee never signed in.")
        desk = screens.open_desks["employee"]
        desk.page.context.clear_cookies()
        desk.page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        _sign_in(desk, me.employee_id, me.password)
        desk.sign_out()
        desk.app.open("/loan/my-loans")
        expect(desk.page).to_have_url(re.compile(r"/auth/"), timeout=30000)

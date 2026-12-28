"""Flow 6: mess fooding setup and its monthly header, then HR's resignation and termination desks.

A resignation comes from the employee; a termination is started by HR. Each uses its own
freshly hired person, so no other flow's employee is affected."""

from __future__ import annotations

import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok

from .conftest import step
from .desk import find
from .test_03_offboarding_policies import RESIGNATION, TERMINATION

MESS = "/api/mess-fooding"
EMPLOYEE = "/api/employee/employee"


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-MES-{n:02d}", title, module="Mess Fooding & Offboarding", route=route, endpoint=endpoint)


def _policy_id(desk, kind: str, name: str) -> int:
    policy = find(desk.api, f"{EMPLOYEE}/company-{kind}-policy-settings/fetch/", lambda r: name in r.values(),
                  company_id=desk.company_id)
    assert policy, f"The '{name}' policy is missing; run the offboarding policies flow first."
    return policy["id"]


@pytest.mark.hr_setup
class TestMessAndOffboarding:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "Mess fooding is set up for the SQA office", "/mess-fooding/mess-fooding-config",
           f"POST {MESS}/mess-fooding/")
    def test_02_mess_config(self, desk):
        office = desk.org.location["name"]
        desk.open("mess-fooding/mess-fooding-config", "Mess Fooding Config")
        listed = ok(desk.api.get(f"{MESS}/mess-fooding/list/", params={"company_id": desk.company_id}), "Mess setups")
        if office not in str(listed):
            form = desk.form("Create Mess Fooding Configuration")
            desk.choose(form, "Location", office)
            desk.save(form, "Create Config", "mess-fooding")
            desk.open("mess-fooding/mess-fooding-config", "Mess Fooding Config")
        expect(desk.row(office)).to_be_visible()

    @_case(3, "This month's mess fooding header exists", "/mess-fooding/mess-fooding-management",
           f"POST {MESS}/mess-fooding-header/")
    def test_03_mess_header(self, desk):
        office, period = desk.org.location["name"], f"SQA {date.today():%B %Y}"
        url = f"{MESS}/mess-fooding-header/list/"
        desk.open("mess-fooding/mess-fooding-management", "Mess Fooding Management")
        listed = ok(desk.api.get(url, params={"company_id": desk.company_id}), "Mess headers")
        if period not in str(listed):
            form = desk.form("Create Mess Fooding Management")
            desk.choose(form, "Mess Fooding Location", office)
            desk.choose(form, "Pay Period", period)
            desk.save(form, "Create Header", "mess-fooding-header")
            desk.open("mess-fooding/mess-fooding-management", "Mess Fooding Management")
        expect(desk.row(period)).to_contain_text(office)

    @_case(4, "An employee drafts a resignation and HR sees it", "/offboarding/employee-resignation-management",
           f"POST {EMPLOYEE}/employee-resignation-requests/create/")
    def test_04_resignation(self, desk, people):
        leaver = people.hire("employee")
        people.grant(leaver.employee_id, ["employee-resignation-request"], ["view", "create"])
        ok(leaver.api.post(f"{EMPLOYEE}/employee-resignation-requests/create/", json_body={
            "resignation_reason": "personal_reasons",
            "notice_period_type": _policy_id(desk, "resignation", RESIGNATION["name"]),
            "notice_period_start_date": (date.today() + timedelta(days=1)).isoformat()}), "Draft a resignation", 200, 201)
        desk.open("offboarding/employee-resignation-management", "Employee Resignation Management")
        desk.search(leaver.employee_id, "employee-resignation-management/fetch")
        row = desk.row(leaver.employee_id)
        expect(row).to_contain_text("Personal Reasons")
        expect(row).to_contain_text(RESIGNATION["name"])

    @_case(5, "HR creates a termination for an employee and it is listed", "/offboarding/employee-termination-management",
           f"POST {EMPLOYEE}/employee-termination-management/create/")
    def test_05_termination(self, desk, people):
        person = people.hire("employee")
        desk.open("offboarding/employee-termination-management", "Employee Termination Management")
        form = desk.form("Create Termination Record")
        desk.choose(form, "Employee", person.employee_id)
        desk.choose(form, "Termination Type", "End of Contract")
        desk.choose(form, "Termination Reason", "Contract Completion")
        desk.choose(form, "Initiated By", "HR Department")
        desk.choose(form, "Notice Period Policy", TERMINATION["name"])
        desk.pick_date(form, "Notice Period Start Date", date.today() + timedelta(days=1))
        desk.save(form, "Create Record", "employee-termination-management/create")
        expect(desk.page.get_by_text(f"ID: {person.employee_id}")).to_be_visible()  # the new record opens
        desk.open("offboarding/employee-termination-management", "Employee Termination Management")
        desk.search(person.employee_id, "employee-termination-management/fetch")
        row = desk.row(person.employee_id)
        expect(row).to_contain_text("Contract Completion")
        expect(row).to_contain_text(TERMINATION["name"])

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

"""
First setup of a company, in the order a real customer does it:

  admin signs in -> sets up the company -> creates the HR account and gives it the HR screens
  -> HR signs in -> HR hires an employee -> the employee signs in and sees only their own data

The admin is FLOW_ADMIN_USERNAME. The HR account and the employee are created by the flow itself,
so it also works on an empty database (tools/local_stack.py). The company is kept and reused;
the two people are deleted at the end.
"""

from __future__ import annotations

import os
from types import SimpleNamespace

import pytest

from core.api_client import BackendApiClient
from core.people import (
    EMPLOYEES,
    HR_FEATURES,
    PERMISSIONS,
    SELF_SERVICE_ACTIONS,
    SELF_SERVICE_FEATURES,
    People,
    TestOrg,
    ok,
)
from core.test_meta import flow_case

COMPANY = "SQA Onboarding Company"
PREFIX = "SQAON"
ME = "/api/auth/get-user-details/"
LIST = f"{EMPLOYEES}/fetch-employees/"
CREATE = f"{EMPLOYEES}/create-basic-information/"


def _case(n: int, title: str, endpoint: str = ""):
    return flow_case(
        tc_id=f"ONB-{n:02d}", title=title, layer="B", module="Onboarding", submodule="First setup",
        severity="Critical", description=title, expected=title, api_endpoint=endpoint,
        preconditions=("The earlier steps of this flow passed.",), steps=(title,),
    )


@pytest.fixture(scope="class")
def state(admin_api):
    """What one step hands to the next; the people it created are removed at the end."""
    if not admin_api.is_superuser:
        pytest.skip("The first setup needs a superuser: set FLOW_ADMIN_USERNAME and FLOW_ADMIN_PASSWORD.")
    data = SimpleNamespace(people=[])
    yield data
    for staff in reversed(data.people):  # the employee first, then the HR account that hired them
        staff.cleanup()


def _employee_body(org: TestOrg) -> dict:
    place = org.location["id"]
    return {"employee_id": f"{PREFIX}00000", "employee_first_name": "SQAFlow", "employee_last_name": "Refused",
            "employee_company": org.company["id"], "employee_department": org.department["id"],
            "employee_designation": org.designations["employee"]["id"], "employee_appointment_location": place,
            "employee_working_location": place, "employee_salary_location": place, "employee_status": "Active",
            "employee_hiring_date": "2026-01-01", "employee_joining_date": "2026-01-01"}


@pytest.mark.onboarding
class TestAdminHrEmployee:
    @_case(1, "The admin signs in and is a superuser", "POST /api/auth/login/")
    def test_01_admin_signs_in(self, state, admin_api):
        ok(admin_api.get(ME), "The admin reads their own account")

    @_case(2, "The admin sets up the company, its location, department and designations")
    def test_02_admin_sets_up_the_company(self, state, admin_api, flow_config):
        # the tests' own company when there is one, so everything stays under it
        state.org = TestOrg(admin_api, flow_config.admin_username, name=os.getenv("FLOW_ORG_NAME") or COMPANY,
                            prefix=os.getenv("FLOW_ORG_PREFIX") or PREFIX)
        assert state.org.company["id"] and state.org.location["id"] and state.org.department["id"]

    @_case(3, "The admin creates the HR account and gives it the HR screens", f"POST {PERMISSIONS}/user-permission/assign/")
    def test_03_admin_creates_hr(self, state, admin_api):
        staff = People(admin_api, state.org)
        state.people.append(staff)
        state.hr = staff.hire("hr")
        state.org.give_access(state.hr.employee_id)

    @_case(4, "HR signs in with the new password, without superuser rights", f"GET {ME}")
    def test_04_hr_signs_in(self, state):
        assert not state.hr.api.is_superuser, "The HR account must not be a superuser."
        ok(state.hr.api.get(ME), "HR reads their own account")
        ok(state.hr.api.get(LIST, params={"company_id": state.org.company["id"]}), "HR opens the employee list")

    @_case(5, "HR hires an employee and gives them their own screens; they set a password at first sign-in", f"POST {CREATE}")
    def test_05_hr_hires_an_employee(self, state):
        staff = People(state.hr.api, state.org)
        state.people.append(staff)
        state.employee = staff.hire("employee")
        staff.grant(state.employee.employee_id, SELF_SERVICE_FEATURES, SELF_SERVICE_ACTIONS)
        found = ok(state.hr.api.get(LIST, params={
            "company_id": state.org.company["id"], "search": state.employee.employee_id}), "HR finds the employee")
        assert [row["employee_id"] for row in found["results"]] == [state.employee.employee_id]

    @_case(6, "The employee reads their own account and cannot open HR's work", f"GET {LIST}")
    def test_06_employee_sees_only_their_own_data(self, state):
        api = state.employee.api
        ok(api.get(ME), "The employee reads their own account")
        assert api.get(LIST, params={"company_id": state.org.company["id"]}).status_code == 403
        assert api.post(CREATE, json_body=_employee_body(state.org)).status_code == 403

    @_case(7, "HR cannot give themselves more access", f"POST {PERMISSIONS}/user-role/add-roles/")
    def test_07_hr_cannot_raise_their_own_access(self, state, admin_api):
        role, extra = People(admin_api, state.org).role_beyond(state.hr.employee_id, HR_FEATURES)
        body = {"user_id": state.hr.employee_id, "role_ids": [role]}
        answer = state.hr.api.post(f"{PERMISSIONS}/user-role/add-roles/", json_body=body)
        if answer.status_code < 300:  # it got through: take it back before failing
            admin_api.post(f"{PERMISSIONS}/user-role/remove-roles/", json_body=body)
        assert answer.status_code == 403, f"HR asked for {extra[:3]}: HTTP {answer.status_code} {answer.text[:300]}"

    @_case(8, "The employee account from .env signs in and reads its own details", f"GET {ME}")
    def test_08_configured_employee_account(self, flow_config):
        if not flow_config.employee_username:
            pytest.skip("Set FLOW_EMPLOYEE_USERNAME and FLOW_EMPLOYEE_PASSWORD to check your own employee account.")
        api = BackendApiClient(flow_config.backend_url, timeout=flow_config.timeout_ms // 1000)
        answer = api.login(flow_config.employee_username, flow_config.employee_password)
        assert answer.status_code == 200, f"Sign-in failed: HTTP {answer.status_code} {answer.text[:200]}"
        ok(api.get(ME), "The account reads its own details")

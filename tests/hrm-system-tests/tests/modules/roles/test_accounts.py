"""What each kind of account may and may not do with employee records."""

from __future__ import annotations

import pytest

from core.people import EMPLOYEES
from core.test_meta import flow_case

LIST = f"{EMPLOYEES}/fetch-employees/"
CREATE = f"{EMPLOYEES}/create-basic-information/"


def _case(tc_id: str, title: str, endpoint: str, expected: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Roles", submodule="Accounts", severity="Critical",
        description=title, expected=expected, api_endpoint=endpoint,
        preconditions=("The test company exists.",), steps=(f"Call `{endpoint}` as each account.",),
    )


@pytest.mark.smoke
@pytest.mark.security
@_case("ROLE-B-001", "The employee list opens for HR, MD and read-only, not for an employee", f"GET {LIST}",
       "200 for HR, MD and read-only; 403 for an employee.")
def test_who_may_list_employees(hr_api, org, employee, readonly, md):
    params = {"company_id": org.company["id"]}
    got = {name: api.get(LIST, params=params).status_code for name, api in (
        ("hr", hr_api), ("md", md.api), ("readonly", readonly.api), ("employee", employee.api))}
    assert got == {"hr": 200, "md": 200, "readonly": 200, "employee": 403}


@pytest.mark.security
@_case("ROLE-B-002", "Only HR may create or delete an employee", f"POST {CREATE}",
       "403 for an employee, a read-only user and the MD. The record stays.")
@pytest.mark.parametrize("role", ["employee", "readonly", "md"])
def test_only_hr_changes_employees(role, request, hr_api, org, employee):
    person = request.getfixturevalue(role)
    created = person.api.post(CREATE, json_body={"employee_id": "SQT00001", "employee_first_name": "SQAFlow",
                                                 "employee_company": org.company["id"]})
    assert created.status_code == 403, f"{role} create: HTTP {created.status_code} {created.text[:300]}"
    deleted = person.api.delete(f"{EMPLOYEES}/{employee.employee_id}/delete/")
    assert deleted.status_code == 403, f"{role} delete: HTTP {deleted.status_code} {deleted.text[:300]}"

    listed = hr_api.get(LIST, params={"company_id": org.company["id"], "page_size": 100}).json()["results"]
    assert employee.employee_id in {e["employee_id"] for e in listed}


@pytest.mark.security
@_case("ROLE-B-003", "Nobody in the test company can list another company's employees", f"GET {LIST}",
       "No employee of the other company is returned.")
@pytest.mark.parametrize("role", ["readonly", "md"])
def test_other_company_is_closed(role, request, hr_api, outsiders):
    other = outsiders.org.company["id"]
    outsiders.create("employee")  # so there is something to protect
    assert hr_api.get(LIST, params={"company_id": other}).json()["count"], "Nothing to protect: no employees there."
    resp = request.getfixturevalue(role).api.get(LIST, params={"company_id": other})
    assert resp.status_code in (200, 400, 403), f"HTTP {resp.status_code} {resp.text[:300]}"
    if resp.status_code == 200:  # an empty list is as closed as a refusal
        body = resp.json()
        assert body["count"] == 0 and body["results"] == [], f"{body['count']} employees of company {other} returned."

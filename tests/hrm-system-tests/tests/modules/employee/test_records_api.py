"""The employee record itself: creating it, finding it in the list, changing its status, deleting it."""

from __future__ import annotations

import pytest

from core.api_client import BackendApiClient
from core.people import EMPLOYEES, ok

from .cases import case

LIST = f"{EMPLOYEES}/fetch-employees/"
CREATE = f"{EMPLOYEES}/create-basic-information/"
STATUS_DATE = {"Resigned": "employee_resigned_date", "Terminated": "employee_termination_date",
               "Retired": "employee_retired_date", "Inactive": "employee_inactive_date"}


def _basic(org, **changes):
    place = org.location["id"]
    return {"employee_id": "SQT99001", "employee_first_name": "SQAFlow", "employee_last_name": "Rules",
            "employee_company": org.company["id"], "employee_department": org.department["id"],
            "employee_designation": org.designations["employee"]["id"], "employee_appointment_location": place,
            "employee_working_location": place, "employee_salary_location": place, "employee_status": "Active",
            "employee_hiring_date": "2026-01-01", "employee_joining_date": "2026-01-01", **changes}


@case("EMP-B-010", "Creating an employee: required data, unique ID, dates in order", submodule="Record", severity="Critical",
      endpoint=f"POST {CREATE}", expected="400 with the reason for each bad input; no employee is created.")
def test_create_rules(hr_api, org, people):
    existing = people.create("employee")["employee_id"]
    cases = {
        "no first name": ({"employee_first_name": ""}, "first name"),
        "ID already taken": ({"employee_id": existing}, "already exists"),
        "ID taken, other letter case": ({"employee_id": existing.lower()}, "already exists"),
        "joining before hiring": ({"employee_hiring_date": "2026-02-01", "employee_joining_date": "2026-01-01"}, "earlier"),
        "resigned without a date": ({"employee_status": "Resigned"}, "required"),
    }
    for name, (changes, reason) in cases.items():
        body = _basic(org, **changes)
        resp = hr_api.post(CREATE, json_body=body)
        assert resp.status_code == 400, f"{name}: HTTP {resp.status_code} {resp.text[:300]}"
        assert reason in resp.text.lower(), f"{name}: the refusal does not say why: {resp.text[:300]}"
    assert hr_api.get(f"{EMPLOYEES}/SQT99001/detail/").status_code == 400, "A refused employee was saved."


@pytest.mark.smoke
@case("EMP-B-011", "The employee list filters by status, department, designation and search", submodule="List",
      endpoint=f"GET {LIST}", expected="Each filter returns exactly the employees that match it, inside the test company.")
def test_list_filters(hr_api, org, people):
    active = people.create("employee", employee_first_name="SQAFlowAlpha")["employee_id"]
    gone = people.create("employee", employee_first_name="SQAFlowBeta", employee_status="Resigned",
                         employee_resigned_date="2026-06-01")["employee_id"]

    def ids(**params):  # every page: the test company can hold more than one page of employees
        found, page = set(), 1
        while True:
            listed = ok(hr_api.get(LIST, params={"company_id": org.company["id"], "page_size": 100,
                                                    "page": page, **params}), "List")
            found |= {row["employee_id"] for row in listed["results"]}
            if page >= listed["total_pages"]:
                return found
            page += 1

    assert {active, gone} <= ids()
    assert gone in ids(status="Resigned") and active not in ids(status="Resigned")
    assert active in ids(status="Active") and gone not in ids(status="Active")
    assert {active, gone} <= ids(department_id=org.department["id"])
    assert not ids(designation_id=org.designations["md"]["id"]) & {active, gone}
    assert ids(search=active) == {active}, "Searching by employee ID did not find exactly that employee."
    assert active in ids(search="SQAFlowAlpha") and gone not in ids(search="SQAFlowAlpha")


@case("EMP-B-012", "The list pages correctly and refuses a missing company or a page past the end", submodule="List",
      endpoint=f"GET {LIST}")
def test_list_paging(hr_api, org, people):
    people.create("employee")
    people.create("employee")
    company = org.company["id"]
    first = ok(hr_api.get(LIST, params={"company_id": company, "page_size": 1, "page": 1}), "Page 1")
    second = ok(hr_api.get(LIST, params={"company_id": company, "page_size": 1, "page": 2}), "Page 2")
    assert first["count"] >= 2 and first["total_pages"] == first["count"] and first["next"]
    assert len(first["results"]) == len(second["results"]) == 1
    assert first["results"][0]["employee_id"] != second["results"][0]["employee_id"], "Two pages show the same employee."
    assert hr_api.get(LIST, params={"company_id": company, "page": first["total_pages"] + 1}).status_code == 400
    assert hr_api.get(LIST).status_code == 400, "The list answered without a company."


@pytest.mark.security
@case("EMP-B-013", "Every status except Active needs its date, and shuts the employee out", submodule="Status",
      severity="Critical", endpoint=f"PATCH {EMPLOYEES}/<id>/update/",
      expected="Resigned, Terminated, Retired and Inactive need their date; On Leave too blocks sign-in; Active restores it.")
def test_status_blocks_sign_in(hr_api, people, flow_config):
    person = people.hire("employee")
    person.api.renew = None  # the account is shut on purpose; do not sign in again behind the test's back
    update = f"{EMPLOYEES}/{person.employee_id}/update/"
    for status, date_field in STATUS_DATE.items():
        missing = hr_api.patch(update, json_body={"employee_status": status})
        assert missing.status_code == 400 and date_field in missing.text, f"{status} without a date: {missing.text[:300]}"

    for status in ["Resigned", "Terminated", "Retired", "Inactive", "On Leave"]:
        ok(hr_api.patch(update, json_body={"employee_status": status,
                                              **({STATUS_DATE[status]: "2026-12-01"} if status in STATUS_DATE else {})}),
           f"Set {status}")
        fresh = BackendApiClient(flow_config.backend_url, timeout=60)
        assert fresh.login(person.employee_id, person.password).status_code == 403, f"{status}: the employee could still sign in."
        assert person.api.get("/api/auth/get-user-details/").status_code == 401, f"{status}: the old session still works."

    ok(hr_api.patch(update, json_body={"employee_status": "Active"}), "Back to Active")
    back = BackendApiClient(flow_config.backend_url, timeout=60)
    assert back.login(person.employee_id, person.password).status_code == 200, "Active did not restore sign-in."
    detail = ok(hr_api.get(f"{EMPLOYEES}/{person.employee_id}/detail/"), "Read")
    assert not any(detail.get(field) for field in STATUS_DATE.values()), "An old exit date stayed after going back to Active."


@case("EMP-B-014", "Every status change is written to the history: who, from, to", submodule="Status",
      endpoint=f"GET {EMPLOYEES}/<id>/status-change-history/", expected="One entry per change, newest first, with the account that made it.")
def test_status_history(hr_api, people, credentials):
    eid = people.create("employee")["employee_id"]
    update = f"{EMPLOYEES}/{eid}/update/"
    steps = [("On Leave", {}), ("Resigned", {"employee_resigned_date": "2026-12-01"}), ("Active", {})]
    for status, extra in steps:
        ok(hr_api.patch(update, json_body={"employee_status": status, **extra}), f"Set {status}")
    rows = ok(hr_api.get(f"{EMPLOYEES}/{eid}/status-change-history/"), "History")["results"]
    assert [(r["old_status"], r["new_status"]) for r in rows] == [("Resigned", "Active"), ("On Leave", "Resigned"), ("Active", "On Leave")]
    assert {r["changed_by_employee_id"] for r in rows} == {credentials[0]}, "The history does not say who changed the status."
    only = ok(hr_api.get(f"{EMPLOYEES}/{eid}/status-change-history/", params={"new_status": "Resigned"}), "Filtered")["results"]
    assert [r["new_status"] for r in only] == ["Resigned"]


@pytest.mark.security
@case("EMP-B-015", "Deleting an employee removes the record, its sections and the login", submodule="Record", severity="Critical",
      endpoint=f"DELETE {EMPLOYEES}/<id>/delete/", expected="Everything about the employee is gone and the account cannot sign in.")
def test_delete_removes_everything(hr_api, org, people, flow_config):
    from core.employee_data import SECTIONS
    person = people.hire("employee")
    person.api.renew = None
    ok(hr_api.post(SECTIONS["contact"].url("create"), json_body=SECTIONS["contact"].body(person.employee_id)), "Contact")
    ok(hr_api.post(SECTIONS["bank"].url("create"), json_body=SECTIONS["bank"].body(person.employee_id)), "Bank")

    ok(hr_api.delete(f"{EMPLOYEES}/{person.employee_id}/delete/"), "Delete")
    people.forget(person.employee_id)
    assert hr_api.get(f"{EMPLOYEES}/{person.employee_id}/detail/").status_code == 400
    for key in ("contact", "bank"):
        assert hr_api.get(SECTIONS[key].url("detail", person.employee_id)).status_code == 400, f"The {key} record stayed behind."
    listed = ok(hr_api.get(LIST, params={"company_id": org.company["id"], "search": person.employee_id}), "List")
    assert listed["count"] == 0
    gone = BackendApiClient(flow_config.backend_url, timeout=60).login(person.employee_id, person.password)
    assert gone.status_code in (400, 401, 403), f"A deleted employee could still sign in: HTTP {gone.status_code}"
    assert hr_api.delete(f"{EMPLOYEES}/{person.employee_id}/delete/").status_code == 400, "Deleting twice did not say so."

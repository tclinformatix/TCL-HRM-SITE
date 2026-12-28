"""Who may see and change employee records: HR, the MD, a read-only user, and an ordinary employee."""

from __future__ import annotations

import pytest

from core.employee_data import SECTIONS
from core.people import EMPLOYEES, ok

from .cases import case

HIER = "/api/employee/employee-hierarchy"
BULK = f"{EMPLOYEES}/bulk"
ROLES = ("hr", "md", "readonly", "employee")
VIEWERS = {"hr", "md", "readonly"}  # may read
HR_ONLY = {"hr"}                    # may change


def _api(request, hr_api, role):
    return hr_api if role == "hr" else request.getfixturevalue(role).api


@pytest.mark.security
@case("EMP-B-040", "Reading employee data: HR, MD and read-only may; an ordinary employee may not", submodule="Permissions",
      severity="Critical", endpoint=f"GET {EMPLOYEES}/...",
      expected="200 for HR, MD and read-only on every read; 403 for an employee, even for their own record.")
@pytest.mark.parametrize("role", ROLES)
def test_who_may_read(role, request, hr_api, org, people, employee):
    subject = people.create("employee")["employee_id"]
    for key in ("personal", "bank", "contact"):
        section = SECTIONS[key]
        ok(hr_api.post(section.url("create"), json_body=section.body(subject)), f"A {key} record to read")
    api = _api(request, hr_api, role)
    reads = [
        f"{EMPLOYEES}/fetch-employees/?company_id={org.company['id']}", f"{EMPLOYEES}/{subject}/detail/",
        f"{EMPLOYEES}/{subject}/status-change-history/", SECTIONS["personal"].url("detail", subject),
        SECTIONS["bank"].url("detail", subject), SECTIONS["contact"].url("detail", subject),
        SECTIONS["emergency"].url("list", subject), f"{HIER}/fetch-all/?company_id={org.company['id']}",
    ]
    if role == "employee":
        reads.append(f"{EMPLOYEES}/{employee.employee_id}/detail/")  # their own record, through the HR route
    wanted = 200 if role in VIEWERS else 403
    got = {url: api.get(url).status_code for url in reads}
    assert set(got.values()) == {wanted}, f"{role}: expected {wanted} everywhere, got {got}"


@pytest.mark.security
@case("EMP-B-041", "Changing employee data is HR's alone: the MD, read-only and employees are refused and nothing changes",
      submodule="Permissions", severity="Critical", endpoint=f"POST/PATCH/DELETE {EMPLOYEES}/...",
      expected="403 on every write; the employee, the section and the reporting line are exactly as before.")
@pytest.mark.parametrize("role", ["md", "readonly", "employee"])
def test_only_hr_writes(role, request, hr_api, org, people):
    api = request.getfixturevalue(role).api
    subject, boss = people.create("employee")["employee_id"], people.create("manager")["employee_id"]
    contact = SECTIONS["contact"]
    ok(hr_api.post(contact.url("create"), json_body=contact.body(subject)), "A contact record")
    line = ok(hr_api.post(f"{HIER}/create/", json_body={"employee": subject, "manager": boss, "hierarchy_level": 1}), "A line")

    writes = [
        ("post", SECTIONS["bank"].url("create"), SECTIONS["bank"].body(subject)),
        ("patch", contact.url("update", subject), contact.change),
        ("delete", contact.url("delete", subject), None),
        ("patch", f"{EMPLOYEES}/{subject}/update/", {"employee_first_name": "Changed"}),
        ("patch", f"{EMPLOYEES}/{subject}/update/", {"employee_status": "Inactive", "employee_inactive_date": "2026-12-01"}),
        ("delete", f"{EMPLOYEES}/{subject}/delete/", None),
        ("post", f"{HIER}/create/", {"employee": boss, "manager": subject, "hierarchy_level": 1}),
        ("patch", f"{HIER}/{line['id']}/update/", {"hierarchy_level": 5}),
        ("post", f"{HIER}/{line['id']}/deactivate/", None),
        ("delete", f"{HIER}/{line['id']}/delete/", None),
        ("get", f"{BULK}/template/excel/?company_id={org.company['id']}", None),
        ("get", f"{EMPLOYEES}/export-report/?company_id={org.company['id']}", None),
    ]
    got = {}
    for method, url, body in writes:
        resp = getattr(api, method)(url, **({"json_body": body} if body is not None else {}))
        got[f"{method.upper()} {url.split('/employee/')[-1][:60]}"] = resp.status_code
    assert set(got.values()) == {403}, f"{role} was not refused everywhere: {got}"

    after = ok(hr_api.get(f"{EMPLOYEES}/{subject}/detail/"), "The employee")
    assert (after["employee_first_name"], after["employee_status"]) == ("SQAFlow", "Active")
    assert hr_api.get(SECTIONS["bank"].url("detail", subject)).status_code == 400, "A refused bank record was saved."
    assert ok(hr_api.get(contact.url("detail", subject)), "Contact")["employee_present_address"] == contact.body(subject)["employee_present_address"]
    kept = ok(hr_api.get(f"{HIER}/fetch-by-employee/", params={"employee_id": subject, "company_id": org.company["id"]}), "Lines")
    assert [(row["manager"], row["hierarchy_level"], row["is_active"]) for row in kept] == [(boss, 1, True)]


@pytest.mark.security
@case("EMP-B-042", "Audit history is for HR and the MD only; read-only users and employees cannot open it", submodule="Permissions",
      endpoint=f"GET {EMPLOYEES}/<id>/history/", expected="200 for HR and the MD; 403 for read-only and an employee.")
@pytest.mark.parametrize("role,wanted", [("hr", 200), ("md", 200), ("readonly", 403), ("employee", 403)])
def test_audit_history_access(role, wanted, request, hr_api, people):
    subject = people.create("employee")["employee_id"]
    got = _api(request, hr_api, role).get(f"{EMPLOYEES}/{subject}/history/")
    assert got.status_code == wanted, f"{role}: HTTP {got.status_code} {got.text[:200]}"


LEAK = ("Known defect: this section does not check the reader's companies; only the employee record and the "
        "personal section do. Anyone with the employee permission can reach any company's data.")
OPEN_SECTIONS = [pytest.param(key, marks=pytest.mark.xfail(strict=True, reason=LEAK)) if key != "personal" else key
                 for key in SECTIONS]


@pytest.mark.security
@case("EMP-B-043", "Nobody in the test company can open an employee of another company, record or section", submodule="Permissions",
      severity="Critical", endpoint=f"GET {EMPLOYEES}/<section>/<id>/detail/",
      expected="The MD and the read-only user are refused. Today only the record and the personal section refuse.")
@pytest.mark.parametrize("role", ["md", "readonly"])
@pytest.mark.parametrize("key", ["record", *OPEN_SECTIONS])
def test_other_company_employee_is_closed(key, role, request, hr_api, outsiders):
    stranger = outsiders.create("employee")["employee_id"]
    api = request.getfixturevalue(role).api
    if key == "record":
        url = f"{EMPLOYEES}/{stranger}/detail/"
    else:
        section = SECTIONS[key]
        ok(hr_api.post(section.url("create"), json_body=section.body(stranger)), f"A {key} record of the stranger")
        url = section.url("list", stranger) if section.by_record_id else section.url("detail", stranger)
    resp = api.get(url)
    assert resp.status_code in (400, 403, 404), f"{role} opened {key} of another company: HTTP {resp.status_code} {resp.text[:200]}"


@pytest.mark.security
@case("EMP-B-046", "Someone who may change employees in one company cannot change another company's sections", submodule="Permissions",
      severity="Critical", endpoint=f"PATCH/POST/DELETE {EMPLOYEES}/<section>/...",
      expected="Refused. Today the employee record is protected, but contact, bank and the other sections are not.")
@pytest.mark.parametrize("action", [pytest.param(a, marks=pytest.mark.xfail(strict=True, reason=LEAK))
                                    for a in ("update-contact", "create-bank", "delete-contact")])
def test_other_company_sections_cannot_be_changed(action, hr_api, people, outsiders):
    clerk = people.hire("employee")
    people.grant(clerk.employee_id, ["employee"], ["view", "create", "update", "delete"])
    stranger = outsiders.create("employee")["employee_id"]
    contact, bank = SECTIONS["contact"], SECTIONS["bank"]
    ok(hr_api.post(contact.url("create"), json_body=contact.body(stranger)), "The stranger's contact")
    before = ok(hr_api.get(contact.url("detail", stranger)), "Before")
    # the record itself is closed to this clerk, which shows the account really is limited to its own company
    assert clerk.api.patch(f"{EMPLOYEES}/{stranger}/update/", json_body={"employee_first_name": "SQAFlow"}).status_code == 400

    resp = {
        "update-contact": lambda: clerk.api.patch(contact.url("update", stranger), json_body={"employee_present_address": "CHANGED"}),
        "create-bank": lambda: clerk.api.post(bank.url("create"), json_body=bank.body(stranger)),
        "delete-contact": lambda: clerk.api.delete(contact.url("delete", stranger)),
    }[action]()
    assert resp.status_code in (400, 403, 404), f"{action}: HTTP {resp.status_code} {resp.text[:200]}"
    after = hr_api.get(contact.url("detail", stranger))
    assert after.status_code == 200 and after.json()["employee_present_address"] == before["employee_present_address"]


@pytest.mark.security
@pytest.mark.xfail(strict=True, reason="Known defect: the status history of ONE employee is not checked against the "
                   "reader's companies (employee_utils.employee_status_change_history, per-employee path).")
@case("EMP-B-045", "The status history of an employee in another company is closed too", submodule="Permissions",
      severity="Critical", endpoint=f"GET {EMPLOYEES}/<id>/status-change-history/",
      expected="Refused for someone without access to that employee's company; today it answers 200 with the history.")
@pytest.mark.parametrize("role", ["md", "readonly"])
def test_other_company_status_history_is_closed(role, request, hr_api, outsiders):
    stranger = outsiders.create("employee")["employee_id"]
    ok(hr_api.patch(f"{EMPLOYEES}/{stranger}/update/", json_body={
        "employee_status": "Resigned", "employee_resigned_date": "2026-12-01"}), "A status change to hide")
    resp = request.getfixturevalue(role).api.get(f"{EMPLOYEES}/{stranger}/status-change-history/")
    assert resp.status_code in (400, 403, 404) or not resp.json().get("results"), \
        f"{role} read the status history of another company's employee: {resp.text[:300]}"


@pytest.mark.security
@case("EMP-B-044", "An employee sees and edits only their own profile through the profile route", submodule="Self service",
      endpoint="GET /api/auth/get-user-details/, POST /api/auth/update-profile/",
      expected="Own data is shown; own name can change; another person's cannot; status and role cannot be changed this way.")
def test_employee_own_profile(hr_api, people):
    me, other = people.hire("employee"), people.create("employee")["employee_id"]
    mine = ok(me.api.get("/api/auth/get-user-details/"), "My details")
    assert mine["user_information"]["employee_id"] == me.employee_id

    ok(me.api.post("/api/auth/update-profile/", json_body={"employee_id": me.employee_id, "employee_middle_name": "Mid"}), "Change my name")
    assert ok(hr_api.get(f"{EMPLOYEES}/{me.employee_id}/detail/"), "As HR sees it")["employee_middle_name"] == "Mid"

    denied = me.api.post("/api/auth/update-profile/", json_body={"employee_id": other, "employee_middle_name": "Hacked"})
    assert denied.status_code == 403, f"HTTP {denied.status_code} {denied.text[:200]}"
    assert ok(hr_api.get(f"{EMPLOYEES}/{other}/detail/"), "Other")["employee_middle_name"] in (None, "")

    me.api.post("/api/auth/update-profile/", json_body={
        "employee_id": me.employee_id, "employee_status": "Resigned", "employee_department": 1, "employee_designation": 1})
    after = ok(hr_api.get(f"{EMPLOYEES}/{me.employee_id}/detail/"), "Still the same")
    assert (after["employee_status"], after["employee_designation_name"]) == ("Active", "SQA Operator"), \
        "The profile route changed a field an employee must not change."

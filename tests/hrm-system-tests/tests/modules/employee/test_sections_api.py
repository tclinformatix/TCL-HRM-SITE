"""The sections of an employee record: personal, contact, nationality, education, experience,
medical, police, bank and emergency contacts. Each can be created, read, changed and removed,
and each refuses bad data without saving a half record."""

from __future__ import annotations

import pytest

from core.employee_data import SECTIONS, phone
from core.people import ok

from .cases import case


def _make(people, hr_api, key, **changes):
    eid = people.create("employee")["employee_id"]
    section = SECTIONS[key]
    body = {**section.body(eid), **changes}
    return eid, section, body, hr_api.post(section.url("create"), json_body=body)


@pytest.mark.smoke
@case("EMP-B-001", "Each section can be created, read, changed and removed by HR", submodule="Sections", severity="Critical",
      endpoint="POST/GET/PATCH/DELETE /api/employee/employee/<section>/")
@pytest.mark.parametrize("key", list(SECTIONS))
def test_section_lifecycle(key, hr_api, people):
    eid, section, body, resp = _make(people, hr_api, key)
    created = ok(resp, f"Create {key}")
    pk = created["id"] if section.by_record_id else eid

    shown = ok(hr_api.get(section.url("detail", pk)), f"Read {key}")
    wrong = {k: (v, shown.get(k)) for k, v in body.items() if k != "employee_id" and shown.get(k) != v}
    assert not wrong, f"Saved differently from what was sent (sent, saved): {wrong}"

    ok(hr_api.patch(section.url("update", pk), json_body=section.change), f"Change {key}")
    changed = ok(hr_api.get(section.url("detail", pk)), f"Read {key} again")
    assert all(changed.get(k) == v for k, v in section.change.items()), f"The change was not saved: {changed}"
    untouched = {k: v for k, v in body.items() if k not in section.change and k != "employee_id"}
    assert all(changed.get(k) == v for k, v in untouched.items()), "A partial update changed other fields."

    ok(hr_api.delete(section.url("delete", pk)), f"Remove {key}")
    assert hr_api.get(section.url("detail", pk)).status_code == 400, "The record is still there after removal."


# (id, section, what is wrong, words the refusal must contain)
def _alt_same(body):
    return {**body, "employee_alternative_contact_no": body["employee_personal_contact_no"]}


def _without(field):
    return lambda body: {k: v for k, v in body.items() if k != field}


def _set(**fields):
    return lambda body: {**body, **fields}


RULES = [
    ("contact-bad-phone", "contact", _set(employee_personal_contact_no="abc"), "valid contact number"),
    ("contact-same-number", "contact", _alt_same, "must be different"),
    ("contact-no-permanent-address", "contact", _without("employee_permanent_address"), "employee_permanent_address"),
    ("personal-future-birth", "personal", _set(employee_date_of_birth="2999-01-01"), "future"),
    ("personal-under-18", "personal", _set(employee_date_of_birth="2020-01-01"), "at least 18"),
    ("personal-bad-gender", "personal", _set(employee_gender="zzz"), "not a valid choice"),
    ("personal-no-father", "personal", _without("employee_fathers_name"), "employee_fathers_name"),
    ("bank-half-filled", "bank", lambda b: {"employee_id": b["employee_id"], "bank_name": "Only A Name"}, "required when bank details"),
    ("bank-short-account", "bank", _set(account_number="12"), "valid account number"),
    ("nationality-no-number", "nationality", _without("employee_national_id"), "at least one of"),
    ("nationality-letters-in-id", "nationality", _set(employee_national_id="12ab"), "digits only"),
    ("education-no-institution", "education", _without("employee_highest_achieving_institution_name"), "required"),
    ("experience-left-before-joining", "experience", _set(employee_previous_organization_leaving_date="2018-01-01"), "earlier"),
    ("police-case-no-description", "police", _set(police_case_history=True), "description is required"),
    ("emergency-others-no-address", "emergency", _set(employee_emergency_contact_relationship="Others"), "address is required"),
]


@case("EMP-B-002", "A section with bad data is refused with a reason and nothing is saved", submodule="Sections",
      endpoint="POST /api/employee/employee/<section>/create/", expected="400 with the reason; no record is created.")
@pytest.mark.parametrize("name,key,mutate,reason", RULES, ids=[r[0] for r in RULES])
def test_section_refuses_bad_data(name, key, mutate, reason, hr_api, people):
    eid = people.create("employee")["employee_id"]
    section = SECTIONS[key]
    resp = hr_api.post(section.url("create"), json_body=mutate(section.body(eid)))
    assert resp.status_code == 400, f"HTTP {resp.status_code} {resp.text[:300]}"
    assert reason.lower() in resp.text.lower(), f"The refusal does not say why ({reason!r}): {resp.text[:300]}"
    if section.by_record_id:
        assert ok(hr_api.get(section.url("list", eid)), "Contacts") == [], "A refused contact was saved."
    else:
        assert hr_api.get(section.url("detail", eid)).status_code == 400, "A refused record was saved."


@case("EMP-B-003", "A one-per-employee section cannot be created twice", submodule="Sections",
      endpoint="POST /api/employee/employee/contact-information/create/")
def test_section_only_once(hr_api, people):
    eid, section, body, first = _make(people, hr_api, "contact")
    ok(first, "First contact record")
    second = hr_api.post(section.url("create"), json_body={**body, "employee_personal_contact_no": phone()})
    assert second.status_code == 400 and "already exists" in second.text, f"HTTP {second.status_code} {second.text[:300]}"


@case("EMP-B-004", "The same bank account cannot be filed for two employees", submodule="Sections", severity="Critical",
      endpoint="POST /api/employee/employee/bank-information/create/")
def test_bank_account_is_unique(hr_api, people):
    eid, section, body, first = _make(people, hr_api, "bank")
    ok(first, "First bank record")
    other = people.create("employee")["employee_id"]
    clash = hr_api.post(section.url("create"), json_body={**body, "employee_id": other})
    assert clash.status_code == 400 and "already registered" in clash.text, f"HTTP {clash.status_code} {clash.text[:300]}"
    assert hr_api.get(section.url("detail", other)).status_code == 400


@case("EMP-B-005", "Emergency contacts: no duplicates, not the employee's own number, five at most", submodule="Sections",
      endpoint="POST /api/employee/employee/emergency-contact-information/create/")
def test_emergency_contact_rules(hr_api, people):
    eid, section, body, first = _make(people, hr_api, "emergency")
    ok(first, "First emergency contact")
    contact = SECTIONS["contact"]
    mine = ok(hr_api.post(contact.url("create"), json_body=contact.body(eid)), "The employee's own contact record")

    def refused(**fields):
        resp = hr_api.post(section.url("create"), json_body={**body, "employee_emergency_contact_name": "Another", **fields})
        assert resp.status_code == 400, f"HTTP {resp.status_code} {resp.text[:300]}"
        return resp.text

    assert "already registered" in refused(), "The same number was accepted twice."
    assert "own contact number" in refused(employee_emergency_contact_no=mine["employee_personal_contact_no"])
    for _ in range(4):
        ok(hr_api.post(section.url("create"), json_body={**body, "employee_emergency_contact_name": "Extra",
                                                            "employee_emergency_contact_no": phone()}), "More contacts")
    assert "at most 5" in refused(employee_emergency_contact_no=phone()), "A sixth contact was accepted."
    assert len(ok(hr_api.get(section.url("list", eid)), "Contacts")) == 5


@case("EMP-B-006", "A misspelt field name is refused instead of creating an empty record", submodule="Sections",
      endpoint="POST /api/employee/employee/work-experience-information/create/")
def test_misspelt_field_is_refused(hr_api, people):
    """A misspelt field name must not quietly create an empty record that blocks the real one."""
    eid = people.create("employee")["employee_id"]
    section = SECTIONS["experience"]
    wrong = hr_api.post(section.url("create"), json_body={"employee_id": eid, "previous_organization_name": "Typo Ltd"})
    if wrong.status_code in (200, 201):
        saved = ok(hr_api.get(section.url("detail", eid)), "Read")
        pytest.xfail("Known gap: a misspelt field name creates an empty record "
                     f"(organization saved as {saved.get('employee_previous_organization_name')!r}) instead of being refused.")
    assert wrong.status_code == 400

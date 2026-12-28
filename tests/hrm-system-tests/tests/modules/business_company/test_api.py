"""Business & Company: the backend life cycle of every entity, without a browser."""

from __future__ import annotations

import pytest

from core.entities import ENTITIES, PREFIX, required_fields, tag
from core.test_meta import flow_case
from core.verdicts import advisories

KEYS = list(ENTITIES)


def _case(tc_id: str, title: str, severity: str = "High"):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Business & Company", submodule="API",
        severity=severity, description=title, expected=title, preconditions=("HRM API is reachable.",),
        steps=("Run the named API operation for the entity in the test id.",),
    )


@pytest.mark.smoke
@pytest.mark.security
@_case("BC-B-001", "List endpoint refuses anonymous callers", "Critical")
@pytest.mark.parametrize("key", KEYS)
def test_list_requires_authentication(anon_api, key):
    resp = anon_api.get(f"{ENTITIES[key].api}/fetch-all/", auth=False)
    assert resp.status_code == 401, f"Anonymous fetch-all returned HTTP {resp.status_code}."


@_case("BC-B-002", "Empty create is rejected with the required fields named")
@pytest.mark.parametrize("key", KEYS)
def test_empty_create_rejected(hr_api, key):
    assert required_fields(hr_api, ENTITIES[key]), "400 response names no required field."


@pytest.mark.smoke
@_case("BC-B-003", "Create, read, update, audit and delete round trip", "Critical")
@pytest.mark.parametrize("key", KEYS)
def test_life_cycle(hr_api, factory, key):
    entity = ENTITIES[key]
    record = factory.create(key)
    rid = record["id"]
    search = record.get(entity.name_field, "") if entity.name_field else ""

    # Employee ID settings live in whichever granted company has none yet.
    owner = record.get("company") if key == "employee_id_settings" else None
    owner = owner.get("id") if isinstance(owner, dict) else owner
    listed = factory.find(entity, rid, search=search, company_id=owner)
    assert listed is not None, "Created record is missing from fetch-all."
    if entity.name_field:
        assert listed[entity.name_field] == record[entity.name_field]
    if key == "employee_id_settings":
        assert record.get("sample_preview"), "No sample ID preview on the new settings."

    field, value = entity.update
    resp = hr_api.patch(f"{entity.api}/{rid}/update/", json_body={field: value})
    assert resp.status_code == 200, f"Update: HTTP {resp.status_code} {resp.text[:300]}"

    if entity.detail:
        read = hr_api.get(f"{entity.api}/{rid}/{entity.detail}/")
        assert read.status_code == 200, f"Detail: HTTP {read.status_code} {read.text[:300]}"
        stored = read.json()
    else:
        stored = factory.find(entity, rid, search=search, company_id=owner)
    assert str(stored.get(field)) == str(value), f"{field} was not saved: {stored.get(field)!r}"

    history = hr_api.get(f"{entity.api}/{rid}/history/")
    if key == "company" and not hr_api.is_superuser:
        # A company created a moment ago is outside this account's grant.
        assert history.status_code == 404, f"History of an ungranted company: HTTP {history.status_code}"
    else:
        assert history.status_code == 200, f"Audit history: HTTP {history.status_code}"
        assert str(value) in history.text, f"Audit history does not record the change of `{field}`."

    if entity.deletable:
        deleted = hr_api.delete(f"{entity.api}/{rid}/delete/")
        assert deleted.status_code in (200, 204), f"Delete: HTTP {deleted.status_code} {deleted.text[:300]}"
        factory.forget(key, rid)
        assert factory.find(entity, rid, search=search, company_id=owner) is None, "Deleted record is still listed."
    else:
        refused = hr_api.delete(f"{entity.api}/{rid}/delete/")
        assert refused.status_code in (404, 405), f"Company delete should be disabled, got {refused.status_code}."


def _rules():
    return [
        pytest.param("industry", lambda f: {"name": f.parent("industry")["name"], "industry_type": "IT"},
                     id="industry-duplicate-name"),
        pytest.param("company_location",
                     lambda f: {**ENTITIES["company_location"].payload(f, "BADPFX"), "location_id_prefix": "ABC"},
                     id="location-non-numeric-prefix"),
        pytest.param("designation", lambda f: {"company": f.company()["id"], "title": "   "},
                     id="designation-blank-title"),
        pytest.param("company_department",
                     lambda f: {"company": f.company()["id"], "name": "SQAFlow_NoType", "department_type": []},
                     id="department-without-type"),
        pytest.param("employee_id_settings", lambda f: {"company": f.company_without_id_settings()["id"], "id_length": 99},
                     id="employee-id-length-99"),
        pytest.param("employee_id_settings",
                     lambda f: {"company": f.company_without_id_settings()["id"], "use_company_prefix": False,
                                "id_format": "{company_prefix}"}, id="employee-id-format-without-number"),
        pytest.param("industry", lambda f: {"name": "", "industry_type": "IT"}, id="industry-blank-name"),
        pytest.param("company", lambda f: {"name": f"{PREFIX}Parent {tag()}", "is_parent_company": True},
                     id="company-invalid-parent"),
        pytest.param("company_group",
                     lambda f: {"name": f"{PREFIX}Group {tag()}", "website": "not-a-valid-url"},
                     id="group-invalid-website"),
        pytest.param("company_department_type", lambda f: {"company": f.company()["id"], "department_type": ""},
                     id="department-type-blank"),
        pytest.param("company_department_type",
                     lambda f: {"company": f.company()["id"],
                                "department_type": f.parent("company_department_type")["department_type"].lower()},
                     id="department-type-duplicate-other-case"),
        pytest.param("designation",
                     lambda f: {"company": f.company()["id"], "title": f"{PREFIX}Title {tag()}",
                                "designation_weight": -5}, id="designation-negative-weight"),
        pytest.param("company_relationship",
                     lambda f: {"from_company": f.company()["id"], "to_company": f.company()["id"],
                                "relationship_type": "PARTNER"}, id="relationship-with-itself"),
        pytest.param("company_relationship",
                     lambda f: {**ENTITIES["company_relationship"].payload(f, ""), "ownership_percentage": "150.00"},
                     id="relationship-ownership-over-100"),
        pytest.param("company_relationship",
                     lambda f: {**ENTITIES["company_relationship"].payload(f, ""),
                                "start_date": "2026-12-31", "end_date": "2026-01-01"},
                     id="relationship-end-before-start"),
    ]


@_case("BC-B-004", "Invalid data is rejected with HTTP 400")
@pytest.mark.parametrize("key,payload", _rules())
def test_business_rules(hr_api, factory, key, payload):
    factory.release(key)  # otherwise "already exists" could reject it for the wrong reason
    resp = hr_api.post(f"{ENTITIES[key].api}/create/", json_body=payload(factory))
    if resp.status_code in (200, 201):
        factory.track(key, resp.json()["id"])  # so the wrongly accepted record is removed
    assert resp.status_code == 400, f"Accepted or crashed: HTTP {resp.status_code} {resp.text[:300]}"


@_case("BC-B-006", "The options endpoint of each screen answers")
@pytest.mark.parametrize("key", [k for k in KEYS if k != "company_group"])  # company group has none
def test_utils(hr_api, key):
    resp = hr_api.get(f"{ENTITIES[key].api}/utils/", params={"static": "true"})
    assert resp.status_code == 200, f"HTTP {resp.status_code} {resp.text[:300]}"
    assert isinstance(resp.json(), dict)


@_case("BC-B-007", "The company hierarchy returns its three relation groups")
def test_company_hierarchy(hr_api, factory):
    factory.create("company_relationship")
    api = ENTITIES["company_relationship"].api
    resp = hr_api.get(f"{api}/hierarchy/{factory.company()['id']}/")
    assert resp.status_code == 200, f"HTTP {resp.status_code} {resp.text[:300]}"
    missing = {"company", "parent_companies", "subsidiaries", "sister_concerns"} - set(resp.json())
    assert not missing, f"Hierarchy response is missing {sorted(missing)}."


@_case("BC-B-008", "Employee ID settings: preview works and a second set per company is refused")
def test_employee_id_preview_and_uniqueness(hr_api, factory):
    entity, places = ENTITIES["employee_id_settings"], ENTITIES["company_location"]
    record = factory.create("employee_id_settings")
    company = factory.company_without_id_settings()["id"]
    # The preview needs a location of the same company.
    made = hr_api.post(f"{places.api}/create/", json_body={**places.payload(factory, tag()), "company": company})
    assert made.status_code in (200, 201), f"Location: HTTP {made.status_code} {made.text[:300]}"
    factory.track("company_location", made.json()["id"])

    body = {"company_id": company, "setting_id": record["id"], "location_id": made.json()["id"]}
    preview = hr_api.post(f"{entity.api}/preview/", json_body=body)
    assert preview.status_code == 200, f"Preview: HTTP {preview.status_code} {preview.text[:300]}"

    second = hr_api.post(f"{entity.api}/create/", json_body={"company": company})
    if second.status_code in (200, 201):
        factory.track("employee_id_settings", second.json()["id"])
    assert second.status_code == 400, f"A second set was not refused: HTTP {second.status_code}"


@pytest.mark.security
@_case("BC-B-005", "Lists and audit history apply the same company scope", "Medium")
def test_company_scope_consistency(hr_api, factory):
    if hr_api.is_superuser:
        pytest.skip("Needs a non-superuser account.")
    outside = factory.other_company()["id"]
    if factory.in_grant(outside):
        pytest.skip("The fixture company is inside this account's grant.")
    leaked = []
    for key in ("company_location", "company_department_type", "designation"):
        entity = ENTITIES[key]
        resp = hr_api.get(f"{entity.api}/fetch-all/", params=factory.list_params(entity, outside))
        if resp.status_code == 200:
            leaked.append(entity.path)
    if leaked:
        advisories.add(
            "BC-SCOPE-LISTS",
            f"These lists answer for a company outside the caller's grant: {', '.join(leaked)}. Audit history "
            "refuses the same company. Confirm with the backend team whether that is intended.",
        )

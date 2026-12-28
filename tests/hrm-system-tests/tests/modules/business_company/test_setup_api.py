"""
Business & Company beyond create/edit/delete: paging, search, refusals, bulk upload,
staff assignment and Employee ID generation. Backend only.
"""

from __future__ import annotations

import pytest

from core.bulk import finished, upload_csv
from core.entities import BASE, ENTITIES, PREFIX, tag
from core.people import EMPLOYEES, ok
from core.test_meta import flow_case

DESIGNATION = ENTITIES["designation"]
D = DESIGNATION.api
DEPARTMENT = f"{BASE}/company-department"
HEADER = "Designation Title,Description,Weight,Is Management,Is Executive"


def _case(tc_id: str, title: str, severity: str = "High"):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Business & Company", submodule="Setup API",
        severity=severity, description=title, expected=title, preconditions=("The test company exists.",),
        steps=("Run the named API operation.",),
    )


@pytest.fixture
def designations(hr_api, org):
    """Three designations of the test company, removed afterwards."""
    stamp, made = tag(), []
    for number in range(3):
        made.append(ok(hr_api.post(f"{D}/create/", json_body={
            "company": org.company["id"], "title": f"{PREFIX}Page {stamp} {number}", "designation_weight": 1}),
            "Create a designation"))
    yield stamp, made
    for record in made:
        hr_api.delete(f"{D}/{record['id']}/delete/")


def _list(api, org, **params):
    return api.get(f"{D}/fetch-all/", params={"company_id": org.company["id"], "paginated": "true", **params})


@_case("BC-B-020", "Lists are paged: size, page count, next page and no repeats")
def test_paging(hr_api, org, designations):
    stamp, made = designations
    first = ok(_list(hr_api, org, search=f"Page {stamp}", page_size=2, page=1), "Page 1")
    second = ok(_list(hr_api, org, search=f"Page {stamp}", page_size=2, page=2), "Page 2")
    assert (first["count"], first["total_pages"], len(first["results"])) == (3, 2, 2)
    assert first["next"] and second["previous"] and not second["next"]
    seen = [r["id"] for r in first["results"] + second["results"]]
    assert sorted(seen) == sorted(r["id"] for r in made), "A record is missing or repeated across pages."
    beyond = _list(hr_api, org, search=f"Page {stamp}", page_size=2, page=3)
    assert beyond.status_code in (400, 404), f"A page past the end returned HTTP {beyond.status_code}"


@_case("BC-B-021", "Search finds exactly the matching records, in any letter case")
def test_search(hr_api, org, designations):
    stamp, made = designations
    one = ok(_list(hr_api, org, search=made[1]["title"].upper()), "Search")
    assert [r["id"] for r in one["results"]] == [made[1]["id"]]
    assert ok(_list(hr_api, org, search=f"{PREFIX}nothing-{stamp}"), "Search")["count"] == 0


@pytest.mark.security
@_case("BC-B-022", "An ordinary employee can neither read nor change any Business & Company record", "Critical")
@pytest.mark.parametrize("key", list(ENTITIES))
def test_employee_is_refused(hr_api, factory, employee, key):
    entity = ENTITIES[key]
    record = factory.create(key)
    params = factory.list_params(entity)
    assert employee.api.get(f"{entity.api}/fetch-all/", params=params).status_code == 403
    assert employee.api.post(f"{entity.api}/create/", json_body=entity.payload(factory, tag())).status_code == 403
    field, value = entity.update
    assert employee.api.patch(f"{entity.api}/{record['id']}/update/", json_body={field: value}).status_code == 403
    # Deleting a company is switched off for everyone, so there the route itself answers 404.
    gone = (403, 404, 405) if key == "company" else (403,)
    assert employee.api.delete(f"{entity.api}/{record['id']}/delete/").status_code in gone
    owner = record.get("company") if key == "employee_id_settings" else None
    assert factory.find(entity, record["id"], search=record.get(entity.name_field or "", ""), company_id=owner) is not None, \
        "The record changed or vanished although the employee was refused."


@pytest.mark.smoke
@_case("BC-B-023", "Bulk upload imports the valid rows, reports the bad ones and skips them", "Critical")
def test_bulk_upload_designations(hr_api, org):
    stamp = tag()
    rows = [f"{PREFIX}Bulk {stamp} A,first,1,No,No", f"{PREFIX}Bulk {stamp} B,second,2,Yes,No",
            ",no title,1,No,No", f"{PREFIX}Bulk {stamp} A,same title twice,1,No,No"]
    sent = upload_csv(hr_api, D, org.company["id"], HEADER, rows)
    assert sent.status_code == 202, f"HTTP {sent.status_code} {sent.text[:300]}"
    job_id = sent.json()["data"]["id"]
    try:
        job = finished(hr_api, D, job_id)
        assert (job["status"], job["total_rows"], job["valid_rows"], job["invalid_rows"]) == ("VALIDATED", 4, 2, 2), job
        bad = ok(hr_api.get(f"{D}/{job_id}/rows/", params={"state": "invalid"}), "Invalid rows")["data"]
        assert sorted(r["row_number"] for r in bad) == [3, 4]
        assert "required" in bad[0]["error_text"], bad[0]["error_text"]
        assert ok(_list(hr_api, org, search=f"Bulk {stamp}"), "List")["count"] == 0, "Rows were imported before confirmation."

        ok(hr_api.post(f"{D}/{job_id}/commit/", json_body={"skip_invalid": True}), "Confirm the import", 202)
        done = finished(hr_api, D, job_id)
        assert (done["status"], done["committed_rows"]) == ("PARTIAL", 2), done
        made = ok(_list(hr_api, org, search=f"Bulk {stamp}"), "Imported")["results"]
        assert sorted(r["title"] for r in made) == [f"{PREFIX}Bulk {stamp} A", f"{PREFIX}Bulk {stamp} B"]
    finally:
        for record in ok(_list(hr_api, org, search=f"Bulk {stamp}"), "Imported")["results"]:
            hr_api.delete(f"{D}/{record['id']}/delete/")


@_case("BC-B-024", "Bulk upload refuses an empty file, a wrong file type, no file and a stranger", "High")
def test_bulk_upload_refusals(hr_api, employee, org):
    company = org.company["id"]
    assert upload_csv(hr_api, D, company, HEADER, [], name="sqa.csv").status_code in (202, 400)
    empty = hr_api.post(f"{D}/upload/csv/", data={"company_id": company}, files={"file": ("e.csv", b"", "text/csv")})
    assert empty.status_code == 400 and "empty" in empty.text.lower(), empty.text[:200]
    wrong = hr_api.post(f"{D}/upload/csv/", data={"company_id": company},
                           files={"file": ("rows.txt", b"a,b\n", "text/plain")})
    assert wrong.status_code == 400 and ".csv" in wrong.text, wrong.text[:200]
    none = hr_api.post(f"{D}/upload/csv/", data={"company_id": company})
    assert none.status_code == 400, f"HTTP {none.status_code} {none.text[:200]}"
    stranger = upload_csv(employee.api, D, company, HEADER, [f"{PREFIX}Nope {tag()},x,1,No,No"])
    assert stranger.status_code == 403, f"An employee could upload: HTTP {stranger.status_code} {stranger.text[:200]}"


@_case("BC-B-025", "HR can place an employee in a designation and department, and the lists agree", "High")
def test_staff_assignment(hr_api, org, people, employee):
    person = people.create("employee")
    employee_id, role = person["employee_id"], org.designations["manager"]["id"]

    ok(hr_api.post(f"{D}/assign-employee-designation/", json_body={
        "employee_id": employee_id, "designation_id": role}), "Assign a designation")
    held = ok(hr_api.get(f"{D}/{role}/employees/"), "Employees of the designation")["employees"]
    assert employee_id in {e["employee_id"] for e in held}
    shown = ok(hr_api.get(f"{EMPLOYEES}/{employee_id}/detail/"), "Employee details")
    assert shown["employee_designation"] == role

    ok(hr_api.post(f"{D}/remove-employee-designation/", json_body={
        "employee_id": employee_id, "designation_id": role}), "Remove the designation")
    held = ok(hr_api.get(f"{D}/{role}/employees/"), "Employees of the designation")["employees"]
    assert employee_id not in {e["employee_id"] for e in held}

    ok(hr_api.post(f"{DEPARTMENT}/assign-employee/", json_body={
        "employee_id": employee_id, "department_id": org.department["id"]}), "Assign the department")
    assert ok(hr_api.get(f"{EMPLOYEES}/{employee_id}/detail/"), "Details")["employee_department"] == org.department["id"]

    other = hr_api.get(f"{D}/fetch-all/", params={"company_id": hr_api.user["company_id"], "paginated": "true"})
    foreign = ok(other, "Designations of HR's own company")["results"][0]["id"]
    refused = hr_api.post(f"{D}/assign-employee-designation/", json_body={
        "employee_id": employee_id, "designation_id": foreign})
    assert refused.status_code == 400 and "company" in refused.text, refused.text[:200]

    denied = employee.api.post(f"{D}/assign-employee-designation/", json_body={
        "employee_id": employee_id, "designation_id": role})
    assert denied.status_code == 403, f"An employee changed a designation: HTTP {denied.status_code}"


@_case("BC-B-026", "Employee IDs are generated in the company's format and never repeat", "High")
def test_employee_id_generation(hr_api, org, people, factory):
    factory.release("employee_id_settings")  # settings other tests of this run made in the test company
    settings = ENTITIES["employee_id_settings"]
    existing = ok(hr_api.get(f"{settings.api}/fetch-all/", params={"company_id": org.company["id"]}), "Settings")
    assert existing["count"] == 0, "The test company already has Employee ID settings; another run is active."
    made = ok(hr_api.post(f"{settings.api}/create/", json_body={
        "company": org.company["id"], "id_length": 4, "starting_number": 1}), "Create the settings")
    try:
        ask = {"company_id": org.company["id"], "location_id": org.location["id"]}
        first = ok(hr_api.get(f"{EMPLOYEES}/auto-generate-id/", params=ask), "Generate")
        new_id = next(v for v in first.values() if isinstance(v, str))
        assert new_id.startswith("SQT") and new_id[-4:].isdigit(), f"Unexpected format: {first}"
        assert ok(hr_api.get(f"{EMPLOYEES}/auto-generate-id/", params=ask), "Generate again") == first, \
            "Asking twice without hiring anyone changed the ID."

        people.create("employee", employee_id=new_id)
        after = ok(hr_api.get(f"{EMPLOYEES}/auto-generate-id/", params=ask), "Generate after hiring")
        assert after != first, "The ID was offered again after an employee took it."
        taken = hr_api.post(f"{EMPLOYEES}/create-basic-information/", json_body={
            "employee_id": new_id, "employee_first_name": "SQAFlow", "employee_company": org.company["id"]})
        assert taken.status_code == 400, f"A used ID was accepted: HTTP {taken.status_code} {taken.text[:200]}"
    finally:
        hr_api.delete(f"{settings.api}/{made['id']}/delete/")

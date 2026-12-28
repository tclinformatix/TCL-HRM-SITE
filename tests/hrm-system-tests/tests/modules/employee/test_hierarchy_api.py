"""Who reports to whom: reporting lines, and the rules that keep the chart sane."""

from __future__ import annotations

import pytest

from core.people import ok

from .cases import case

BASE = "/api/employee/employee-hierarchy"


def _line(api, employee, manager, level=1, **extra):
    return api.post(f"{BASE}/create/", json_body={"employee": employee, "manager": manager, "hierarchy_level": level, **extra})


@pytest.mark.smoke
@case("EMP-B-020", "A reporting line can be created, found in every view, changed, retired and deleted", submodule="Hierarchy",
      severity="Critical", endpoint=f"POST {BASE}/create/")
def test_reporting_line_lifecycle(hr_api, org, people):
    staff, boss = people.create("employee")["employee_id"], people.create("manager")["employee_id"]
    company = org.company["id"]
    made = ok(_line(hr_api, staff, boss, is_primary=True), "Create the line")
    assert (made["employee"], made["manager"], made["is_active"], made["is_primary"], made["company"]) == (staff, boss, True, True, company)

    listed = ok(hr_api.get(f"{BASE}/fetch-all/", params={"company_id": company, "page_size": 100}), "List")["results"]
    assert made["id"] in {row["id"] for row in listed}
    mine = ok(hr_api.get(f"{BASE}/fetch-by-employee/", params={"employee_id": staff, "company_id": company}), "By employee")
    assert [row["manager"] for row in mine] == [boss]
    team = ok(hr_api.get(f"{BASE}/fetch-subordinates/", params={"manager_id": boss, "company_id": company}), "Team")
    assert staff in str(team), f"The manager's team does not list the employee: {team}"
    graph = ok(hr_api.get(f"{BASE}/graph/", params={"company_id": company}), "Chart")
    assert {node["id"] for node in graph["nodes"]} >= {staff, boss} and graph["stats"]["edge_count"] >= 1

    ok(hr_api.patch(f"{BASE}/{made['id']}/update/", json_body={"hierarchy_level": 2}), "Change the level")
    assert ok(hr_api.get(f"{BASE}/fetch-by-employee/", params={"employee_id": staff, "company_id": company}), "Again")[0]["hierarchy_level"] == 2

    retired = ok(hr_api.post(f"{BASE}/{made['id']}/deactivate/"), "Retire the line")
    assert "deactivated" in str(retired)
    line = ok(hr_api.get(f"{BASE}/fetch-by-employee/", params={"employee_id": staff, "company_id": company}), "After")[0]
    assert (line["is_active"], line["is_primary"]) == (False, False) and line["effective_to"], "A retired line must not stay primary or open."
    assert hr_api.post(f"{BASE}/{made['id']}/deactivate/").status_code == 400, "Retiring twice was accepted."

    ok(hr_api.delete(f"{BASE}/{made['id']}/delete/"), "Delete the line")
    assert not ok(hr_api.get(f"{BASE}/fetch-by-employee/", params={"employee_id": staff, "company_id": company}), "Gone")


@case("EMP-B-021", "Bad reporting lines are refused: self, level 0, same manager or level twice, loops, other company, two primaries",
      submodule="Hierarchy", endpoint=f"POST {BASE}/create/", expected="400 with the reason; the chart stays as it was.")
def test_reporting_line_rules(hr_api, org, people):
    staff, boss, third = (people.create("employee")["employee_id"] for _ in range(3))
    outsider = ok(hr_api.get("/api/employee/employee/fetch-employees/", params={
        "company_id": hr_api.user["company_id"], "page_size": 1}), "Someone in another company")["results"][0]["employee_id"]
    ok(_line(hr_api, staff, boss, 1, is_primary=True), "First line")

    def refused(reason, *args, **kw):
        resp = _line(hr_api, *args, **kw)
        assert resp.status_code == 400, f"{reason}: HTTP {resp.status_code} {resp.text[:300]}"
        assert reason in resp.text.lower(), f"The refusal does not say why ({reason!r}): {resp.text[:300]}"

    refused("report to themselves", staff, staff, 2)
    refused("at least 1", staff, third, 0)
    refused("already reports to", staff, boss, 2)                    # the same manager twice
    refused("already has a reporting line at level 1", staff, third, 1)   # the same level twice
    refused("loop", boss, staff, 1)                                   # the boss would report to their own report
    refused("different company", staff, outsider, 3)
    refused("already has a primary", staff, third, 2, is_primary=True)
    lines = ok(hr_api.get(f"{BASE}/fetch-by-employee/", params={"employee_id": staff, "company_id": org.company["id"]}), "Lines")
    assert len(lines) == 1, "A refused line was saved."

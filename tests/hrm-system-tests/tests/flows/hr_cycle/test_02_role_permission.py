"""
A role change moves the menu and the access: a plain employee cannot open Salary Grades;
HR gives them a role with that permission and the page, menu entry and API open up;
HR takes the role away and all three close again.
"""

from __future__ import annotations

import pytest
from playwright.sync_api import expect

from core.people import PERMISSIONS, ok
from core.waits import wait_for_idle_ui

from ..self_service.conftest import step

ROLE = "SQA Cycle Role"
ROUTE, LINK = "salary/salary-grades", "a[href*='salary/salary-grades']"
API = "/api/service_payroll/salary-grades/fetch-all/"
DENIED = "Access Denied"


def _case(number: int, title: str, endpoint: str):
    return step(f"CYC-ROLE-{number:02d}", title, module="Roles and permissions", route=f"/{ROUTE}", endpoint=endpoint)


@pytest.fixture(scope="class")
def cycle(org, hr_api, people, screens, frontend):
    """The employee, the role that grants one page, and what the employee's menu showed before."""
    listed = ok(hr_api.get(f"{PERMISSIONS}/role/fetch-all/"), "Roles")
    listed = listed.get("results", listed) if isinstance(listed, dict) else listed
    role = next((r for r in listed if r["name"] == ROLE), None)
    if role is None:
        role = ok(hr_api.post(f"{PERMISSIONS}/role/create/", json_body={
            "name": ROLE, "description": "Flow tests: opens Salary Grades", "is_active": True}), "Create the role")
        role = role.get("data", role)
    # by name: staging serves no permission list, and takes these
    ok(hr_api.post(f"{PERMISSIONS}/role-permission/set-matrix/", json_body={
        "role_id": role["id"], "grants": [{"feature": "salary-grade", "action": "view"}], "revokes": []}),
        "Let the role view salary grades")
    person = people.hire("employee")
    return {"role": role["id"], "person": person, "company": org.company["id"]}


def _visit(screens, cycle):
    """The employee opens the page fresh; returns (their page, whether it was refused, the menu)."""
    desk = screens.signed_in(cycle["person"], "employee")
    desk.page.goto(f"{screens.frontend.url}/{ROUTE}?company={cycle['company']}")
    wait_for_idle_ui(desk.page)
    denied = desk.page.get_by_text(DENIED)
    title = desk.page.get_by_role("button", name="Feature Audit History")
    title = title.or_(desk.page.get_by_role("table")).or_(denied).first
    expect(title).to_be_visible(timeout=30000)
    return desk.page, denied.count() > 0, desk.page.locator("body").inner_text()


def _api_status(cycle) -> int:
    return cycle["person"].api.get(API, params={"company_id": cycle["company"]}).status_code


@pytest.mark.self_service
class TestRoleChangesAccess:
    @_case(1, "Without the role: the page is refused and the API answers 403", f"GET {API}")
    def test_01_no_access(self, cycle, screens):
        _, denied, menu = _visit(screens, cycle)
        assert denied, "A plain employee opened Salary Grades."
        assert _api_status(cycle) == 403
        cycle["menu"] = menu.count("Salary")

    @_case(2, "HR gives the role: page, menu and API open", f"POST {PERMISSIONS}/user-role/add-roles/")
    def test_02_role_given(self, cycle, screens, hr_api):
        ok(hr_api.post(f"{PERMISSIONS}/user-role/add-roles/", json_body={
            "user_id": cycle["person"].employee_id, "role_ids": [cycle["role"]]}), "Give the role")
        assert _api_status(cycle) == 200, f"The API still answers {_api_status(cycle)} after the role was given."
        page, denied, menu = _visit(screens, cycle)
        assert not denied, "The page is still refused after the role was given."
        assert page.locator(LINK).count() or menu.count("Salary") > cycle["menu"], "The menu did not gain the page."

    @_case(3, "HR removes the role: page and API close again", f"POST {PERMISSIONS}/user-role/remove-roles/")
    def test_03_role_removed(self, cycle, screens, hr_api):
        ok(hr_api.post(f"{PERMISSIONS}/user-role/remove-roles/", json_body={
            "user_id": cycle["person"].employee_id, "role_ids": [cycle["role"]]}), "Remove the role")
        assert _api_status(cycle) == 403, f"The API still answers {_api_status(cycle)} after the role was removed."
        page, denied, _ = _visit(screens, cycle)
        assert denied, "The page still opens after the role was removed."
        assert not page.locator(LINK).count(), "The menu still offers the page."

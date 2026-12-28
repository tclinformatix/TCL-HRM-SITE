"""Flow 2, Leave: HR sets up the leave policy, checks its signatory route, an employee applies for leave,
and HR sees the request, the balance and the encashment desk."""

from __future__ import annotations

import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok
from core.waits import wait_for_idle_ui

from .conftest import step
from .desk import find

LEAVE = "/api/service_leave_management"
POLICY = {"name": "SQA Annual Leave", "days": "14", "carry": "0"}


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-LEV-{n:02d}", title, module="Leave", route=route, endpoint=endpoint)


def _policy(desk):
    return find(desk.api, f"{LEAVE}/leave-policies/fetch/", lambda r: r.get("leave_type") == POLICY["name"],
                company_id=desk.company_id)


def _layers(desk) -> list:
    body = ok(desk.api.get(f"{LEAVE}/leave-signatory-layers/fetch/", params={
        "company_id": desk.company_id, "location_id": desk.org.location["id"], "policy_id": _policy(desk)["id"]}),
        "Signatory layers")
    return body.get("results", body.get("data", [])) if isinstance(body, dict) else body


@pytest.mark.hr_setup
class TestLeaveSetup:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, f"Leave policy '{POLICY['name']}': 14 paid days a year, active", "/leave-management/leave-policy",
           f"POST {LEAVE}/leave-policies/create/")
    def test_02_leave_policy(self, desk):
        desk.open("leave-management/leave-policy", "Leave Policy")
        if _policy(desk) is None:
            form = desk.form("Create Leave Policy")
            desk.fill(form, "Leave Type Name", POLICY["name"])
            desk.fill(form, "Leave Days Per Year", POLICY["days"])
            desk.fill(form, "Carry Forward (%)", POLICY["carry"])
            desk.tick(form, "Is Paid Leave?", True)
            desk.tick(form, "Active Policy Status", True)
            desk.tick(form, "Is Special Leave?", False)
            desk.tick(form, "Include Earned Leave?", False)
            desk.save(form, "Create Policy", "leave-policies/create")
            desk.open("leave-management/leave-policy", "Leave Policy")  # staging leaves the list after a create
        policy = _policy(desk)
        assert policy is not None, "The leave policy is not stored."
        assert int(policy.get("leave_days_per_year") or 0) == int(POLICY["days"]) and policy.get("is_active"), \
            f"Stored differently: {policy}"
        desk.state["policy"] = policy
        desk.search(POLICY["name"], "leave-policies/fetch")
        expect(desk.row(POLICY["name"])).to_contain_text(POLICY["days"])

    @_case(3, "Signatory layer: the MD approves the policy's requests at the SQA office",
           "/leave-management/signatory-layers", f"POST {LEAVE}/leave-signatory-layers/create/")
    def test_03_signatory_layer(self, desk, md):
        desk.open("leave-management/signatory-layers", "Signatory Layers")
        desk.row(desk.org.location["name"]).click()
        expect(desk.page.get_by_text("Leave Policies & Approval Workflows")).to_be_visible()
        desk.page.get_by_text(POLICY["name"], exact=True).first.click()
        layers = _layers(desk)
        if not layers:
            form, save, url = desk.form("Add First Layer"), "Create Layer", "leave-signatory-layers/create"
        else:  # the kept layer: an earlier run's MD was cleaned up, so HR names this run's MD
            desk.row("Layer 1")
            wait_for_idle_ui(desk.page)
            desk.page.wait_for_timeout(1500)  # the accordion slides open; its row menu closes if opened mid-slide
            desk.row_action("Layer 1", "Edit")
            form, save, url = desk.page.locator(".modal.show").last, "Update Layer", "leave-signatory-layers/"
        if md.employee_id not in str(layers):
            form.get_by_text("Search and select one or more signatory employees").click()
            desk.page.get_by_placeholder(re.compile("Search", re.I)).last.fill(md.employee_id)
            desk.page.get_by_text(md.employee_id).last.click()
            form.locator(".modal-title").click()  # close the list; it covers the save button
        desk.save(form, save, url)
        layers = _layers(desk)
        assert layers and md.employee_id in str(layers), f"The layer does not list the MD: {str(layers)[:400]}"

    @_case(4, "An employee applies for two days of leave next week", "/leave-management/my-leave-requests",
           f"POST {LEAVE}/employee-leave-request/create/")
    def test_04_employee_applies(self, desk, employee):
        start = date.today() + timedelta(days=7)
        while start.strftime("%A") not in ("Sunday", "Monday", "Tuesday", "Wednesday"):
            start += timedelta(days=1)
        request = ok(employee.api.post(f"{LEAVE}/employee-leave-request/create/", json_body={
            "leave_policy": desk.state["policy"]["id"], "leave_start_date": start.isoformat(),
            "leave_end_date": (start + timedelta(days=1)).isoformat(), "leave_reason": "SQA HR setup flow"}),
            "Apply for leave")
        assert request.get("status", "").lower() == "pending", f"Not pending: {request}"
        desk.state["leave"] = request

    @_case(5, "HR sees the request in Leave Management, pending", "/leave-management/employee-leave-management",
           f"GET {LEAVE}/leave-management/fetch/")
    def test_05_hr_sees_request(self, desk, employee):
        desk.open("leave-management/employee-leave-management", "Leave Management")
        desk.search(employee.employee_id, "leave-management")
        row = desk.row(employee.employee_id)
        expect(row).to_contain_text(POLICY["name"])
        expect(row).to_contain_text(re.compile("pending", re.I))

    @_case(6, "Leave Balances shows the employee's balance for the policy", "/leave-management/leave-balance",
           f"GET {LEAVE}/employee-leave-balances/")
    def test_06_leave_balance(self, desk, employee):
        desk.open("leave-management/leave-balance", "Leave Balance")
        desk.search(employee.employee_id, "employee-leave-balances")
        rows = desk.page.locator("table:visible tbody tr").filter(has_text=employee.employee_id)
        expect(rows.filter(has_text=POLICY["name"]).first).to_be_visible()  # one row per leave policy

    @_case(7, "HR opens Employee Encashment Management; the list loads", "/leave-management/employee-encashment",
           f"GET {LEAVE}/leave-encashment-management/fetch/")
    def test_07_encashment_desk(self, desk):
        with desk.page.expect_response(lambda r: "leave-encashment-management/fetch" in r.url) as answer:
            desk.open("leave-management/employee-encashment", "Employee Encashment Management")
        assert answer.value.ok, f"List: HTTP {answer.value.status}"
        expect(desk.page.locator("table:visible tbody tr").first).to_be_visible()

    @_case(8, "An employee asks to encash leave and HR sees the request", "/leave-management/employee-encashment",
           f"POST {LEAVE}/leave-encashment-requests/create/")
    def test_08_encashment_request(self, desk):
        pytest.skip("Encashment needs earned-leave balance, which builds up from months of attendance; "
                    "a new test employee has none.")

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

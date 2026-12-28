"""Flow 9, Salary Advance and Early Payout: HR records the rules, an employee asks for an advance,
HR sees it, and the report and payout screens open."""

from __future__ import annotations

import re
from datetime import date, datetime

import pytest
from playwright.sync_api import expect

from core.approvals import decide, steps_of
from core.payroll_books import PayrollBooks
from core.people import ok
from core.waits import poll

from .conftest import step
from .desk import find
from .kept import record_rules
from .test_07_appraisal import _assign_salary

PAY = "/api/service_payroll"


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-ADV-{n:02d}", title, module="Salary Advance & Early Payout", route=route, endpoint=endpoint)


def _lists(desk, route: str, heading: str, url_part: str) -> None:
    """The screen loads its list from the server and shows its table."""
    with desk.page.expect_response(lambda r: url_part in r.url and r.request.method == "GET") as answer:
        desk.open(route, heading)
    assert answer.value.ok, f"{route}: HTTP {answer.value.status}"
    expect(desk.page.locator("table:visible tbody tr").first).to_be_visible()


def _approved_run(people, org, approvals, hr_api, approver) -> tuple:
    """A new employee with their own payroll run, calculated, finalized and approved but not paid: the only
    state the backend takes an early payout from. The run holds nobody else, so no other run is touched."""
    company = org.company["id"]
    staff = people.hire("employee")
    people.forget(staff.employee_id)  # someone in a finalized run cannot be deleted
    structure = find(hr_api, f"{PAY}/salary-structures/fetch-all/",
                     lambda r: "SQA Operator Structure" in r.values(), company_id=company)
    period = find(hr_api, f"{PAY}/pay-periods/fetch/",
                  lambda r: f"SQA {date.today():%B %Y}" in r.values(), company_id=company)
    assert structure and period, "Run the payroll setup flow first: the salary structure or pay period is missing."
    ok(hr_api.post(f"{PAY}/employee-salary-structures/create/", json_body={
        "employee": staff.employee_id, "salary_structure": structure["id"], "salary_amount": "20000",
        "effective_from": "2026-01-01", "company": company}), "Assign a salary")

    books = PayrollBooks(approvals.erp, org, approvals.company)
    books.ensure()
    made = ok(hr_api.post(f"{PAY}/payroll-runs/create/", json_body={
        "company": company, "location": [org.location["id"]], "pay_period": period["id"],
        "run_name": f"SQA Early Payout {datetime.now():%d %b %H:%M:%S}",
        "employees": [staff.record.get("id") or staff.employee_id]}), "Create the run")
    url = f"{PAY}/payroll-runs/{made.get('data', made)['id']}"

    def read():
        return ok(hr_api.get(f"{url}/detail/"), "The payroll run")

    def reaches(status: str):
        poll(lambda: read()["status"] == status, timeout=150, what=f"the run to be {status}")

    books.assign_cost_center()
    ok(hr_api.post(f"{url}/calculate/", json_body={}), "Calculate", 200, 201, 202)
    reaches("CALCULATED")

    def finalize():
        return hr_api.post(f"{url}/finalize/", json_body={})

    people.grant(approver.employee_id, ("payroll-run-management",), ("view", "approve", "reject", "override"))
    sent = approvals.submit("payroll_run", finalize, approver)
    assert sent.ok, f"Finalize: HTTP {sent.status_code} {sent.text[:400]}"
    reaches("FINALIZED")
    poll(lambda: bool(steps_of(read())), timeout=90, what="the run to reach its signatory")
    answer = decide(approver, steps_of(read())[0], "approve", "SQA early payout: approved")
    assert answer.ok, f"Approve the run: HTTP {answer.status_code} {answer.text[:400]}"
    reaches("APPROVED")
    return staff, made.get("data", made)["id"]


@pytest.mark.hr_setup
class TestAdvanceAndPayout:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "Salary advance settings are saved", "/salary/salary-advance-settings", f"PATCH {PAY}/salary-advances/settings/")
    def test_02_advance_settings(self, desk):
        record_rules(desk, "salary/salary-advance-settings", "Advance Settings", "salary-advances/settings")

    @_case(3, "Early payout settings are saved", "/salary/early-payout-settings", "PATCH early payout settings")
    def test_03_payout_settings(self, desk):
        record_rules(desk, "salary/early-payout-settings", "Early Payout Settings", "settings")

    @_case(4, "An employee asks for a salary advance and HR sees it", "/salary/salary-advance-management",
           f"POST {PAY}/salary-advances/employee/create/")
    def test_04_advance_request(self, desk, people):
        borrower = people.hire("employee")
        people.grant(borrower.employee_id, ["my-advances"], ["view", "create"])
        _assign_salary(desk, borrower)  # the advance limit comes from the salary
        period = find(desk.api, f"{PAY}/pay-periods/fetch/",
                      lambda r: f"SQA {date.today():%B %Y}" in r.values(), company_id=desk.company_id)
        assert period, "This month's pay period is missing; run the payroll setup flow first."
        ok(borrower.api.post(f"{PAY}/salary-advances/employee/create/", json_body={
            "advance_amount": "3000", "advance_date": date.today().isoformat(), "recovery_start_period": period["id"],
            "recovery_installments": 1, "reason": "SQA HR setup flow"}), "Ask for an advance", 200, 201)
        desk.open("salary/salary-advance-management", "Advance Management")
        desk.search(borrower.employee_id, "salary-advances/fetch-all")
        expect(desk.row(borrower.employee_id)).to_contain_text(re.compile(r"3,?000"))

    @_case(5, "Salary Advance Reports opens with its catalogue", "/salary/salary-advance-reports")
    def test_05_advance_reports(self, desk):
        desk.open("salary/salary-advance-reports", "Advance Reports")
        expect(desk.page.get_by_text("Report Catalogue").first).to_be_visible()

    @_case(6, "My Early Payouts and Employee Early Payouts load their lists", "/salary/employee-early-payouts")
    def test_06_early_payouts(self, desk):
        _lists(desk, "salary/my-early-payouts", "My Early Payouts", "early")
        _lists(desk, "salary/employee-early-payouts", "Employee Early Payouts", "early")

    @_case(7, "Emergency Advance & Early Payouts loads its list", "/salary/emergency-advance-payouts")
    def test_07_emergency_payouts(self, desk):
        _lists(desk, "salary/emergency-advance-payouts", "Emergency Advance & Early Payouts", "emergency-advance-payouts")

    @_case(8, "An early payout is requested and HR sees it", "/salary/employee-early-payouts", "POST early payout")
    def test_08_early_payout_request(self, desk, people, org, approvals):
        approver = people.hire("md", employee_last_name="Director")
        staff, run_id = _approved_run(people, org, approvals, desk.api, approver)
        own = f"{PAY}/my-payroll-payment-collection"
        people.grant(staff.employee_id, ("my-payroll-payment-collection",), ("view", "create", "update", "submit"))
        made = ok(staff.api.post(f"{own}/create/", json_body={
            "payroll_run": run_id, "reason": "SQA HR setup flow: needed early"}), "Ask for an early payout")
        pk = made.get("data", made)["id"]

        def submit():
            return staff.api.post(f"{own}/{pk}/submit/", json_body={})

        sent = approvals.submit("payroll_payment_collection", submit, approver)
        assert sent.ok, f"Submit: HTTP {sent.status_code} {sent.text[:400]}"
        desk.open("salary/employee-early-payouts", "Employee Early Payouts")
        desk.search(staff.employee_id, "payroll-payment-collection")
        expect(desk.row(staff.employee_id)).to_contain_text(re.compile("pending", re.I))

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

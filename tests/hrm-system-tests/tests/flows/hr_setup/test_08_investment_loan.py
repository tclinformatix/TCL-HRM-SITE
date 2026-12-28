"""Flow 8, Investment and Loan: HR sets up a loan type and the loan rules, an employee asks for a loan and
declares an investment, and HR sees both on the management screens."""

from __future__ import annotations

import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok

from .conftest import step
from .kept import keep, record_rules

PAY = "/api/service_payroll"
INVEST = "/api/employee/employee/employee-investment-requests"
LOAN_TYPE = "SQA Staff Loan"


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-LON-{n:02d}", title, module="Investment & Loan", route=route, endpoint=endpoint)


def _fiscal_year() -> str:
    today = date.today()
    first = today.year if today.month >= 7 else today.year - 1
    return str(first)


@pytest.mark.hr_setup
class TestInvestmentAndLoan:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, f"Loan type '{LOAN_TYPE}': up to 100000, 5%, 12 months", "/loan/loan-types", f"POST {PAY}/loan-types/create/")
    def test_02_loan_type(self, desk):
        desk.state["loan_type"] = keep(
            desk, route="loan/loan-types", heading="Loan Types", api=f"{PAY}/loan-types", name=LOAN_TYPE,
            name_field="Loan Name", opener="Create Loan Type", create="Create Loan Type",
            fields={"Maximum Loan Amount": "100000", "Interest Rate (% per year)": "5",
                    "Max Repayment Period (months)": "12"})

    @_case(3, "Loan settings are saved", "/loan/loan-settings", f"PATCH {PAY}/loan/settings/")
    def test_03_loan_settings(self, desk):
        record_rules(desk, "loan/loan-settings", "Loan Settings", "loan/settings")

    @_case(4, "An employee asks for a loan and HR sees it", "/loan/loan-management", f"POST {PAY}/loan/employee/create/")
    def test_04_loan_request(self, desk, people):
        borrower = people.hire("employee")
        people.grant(borrower.employee_id, ["my-loans"], ["view", "create"])
        today = date.today()
        ok(borrower.api.post(f"{PAY}/loan/employee/create/", json_body={
            "loan_type": desk.state["loan_type"]["id"], "loan_amount": "12000", "interest_rate": "5", "loan_date": today.isoformat(),
            "repayment_start_date": (today + timedelta(days=35)).isoformat(), "total_installments": 6,
            "reason": "SQA HR setup flow"}), "Ask for a loan", 200, 201)
        desk.open("loan/loan-management", "Loan Management")
        desk.search(borrower.employee_id, "loan/loan")
        row = desk.row(borrower.employee_id)
        expect(row).to_contain_text(LOAN_TYPE)
        expect(row).to_contain_text(re.compile(r"12,?000"))

    @_case(5, "Loan repayments, calculator and reports open", "/loan/loan-repayments")
    def test_05_loan_screens(self, desk):
        desk.open("loan/loan-repayments", "Loan Repayments")
        desk.open("loan/loan-reports", "Loan Reports")
        desk.open("loan/loan-calculator", "Loan Calculator")
        expect(desk.button("Calculate")).to_be_visible()

    @_case(6, "An employee declares an investment and HR sees it", "/investment/employee-investment-management",
           f"POST {INVEST}/create/")
    def test_06_investment(self, desk, people):
        investor = people.hire("employee")
        people.grant(investor.employee_id, ["employee-investment-request"], ["view", "create"])
        kinds = ok(investor.api.get(f"{INVEST}/utils/", params={"static": "true"}), "Investment types")
        choices = kinds.get("investment_type", kinds.get("investment_types"))
        first = next(iter(choices)) if isinstance(choices, dict) else choices[0]
        kind = first.get("value", first.get("id")) if isinstance(first, dict) else first
        ok(investor.api.post(f"{INVEST}/create/", json_body={
            "fiscal_year": _fiscal_year(), "investment_type": kind, "investment_amount": "7500",
            "investment_date": date.today().isoformat(), "investment_description": "SQA HR setup flow"}),
            "Declare an investment", 200, 201)
        desk.open("investment/employee-investment-management", "Employee Investment Management")
        desk.search(investor.employee_id, "employee-investment-management/fetch")
        expect(desk.row(investor.employee_id)).to_contain_text(re.compile(r"7,?500"))

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

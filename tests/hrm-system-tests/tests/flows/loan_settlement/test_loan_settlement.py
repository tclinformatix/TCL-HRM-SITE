"""
Loan settlement, the money paid in outside payroll (rebuilt Loan Repayments page).

A new employee takes a loan of the kept loan type, it is approved and paid out in cash, and the
employee settles part of it. Finance records the money, sees it on the repayments list and voids it.
"""

from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

import pytest
from playwright.sync_api import expect

from core.approvals import decide, steps_of
from core.people import ok
from core.test_meta import flow_case

from ..hr_setup.conftest import desk  # noqa: F401  (fixture)
from ..self_service import sign
from ..self_service.flow import PAY, lookup

MINE = f"{PAY}/loan/employee/settlements"
HR = f"{PAY}/loan-settlements"
REPAID = f"{PAY}/loan-repayments"
LENT, PART = Decimal("12000"), Decimal("3000")

pytestmark = pytest.mark.loan_settlement


def _case(n: int, title: str):
    return flow_case(
        tc_id=f"LST-{n:02d}", title=title, layer="BF", module="Loan", submodule="Loan settlement",
        severity="Critical", description=title, expected=title, route="/loan/loan-repayments",
        api_endpoint=f"{HR}/", preconditions=("HR setup has run: the loan type and ERP accounting exist.",),
        steps=("The employee, the signatory and Finance act as the title says.",),
    )


def _approve(person, url: str) -> None:
    record = ok(person.api.get(url), "Open the request as its signatory")
    pending = [s for s in steps_of(record) if str(s.get("status", "")).lower() == "pending"]
    assert pending, f"The signatory is offered no pending step: {steps_of(record)}"
    ok(decide(person, pending[0], "approve"), "Approve")


@pytest.fixture(scope="module")
def cash_account(hr_api, org) -> str:
    found = ok(hr_api.get(f"{PAY}/loan/erp-cash-accounts/", params={"company_id": org.company["id"]}), "Cash accounts")
    if not found.get("default_cash_account_id"):
        pytest.skip("The test company has no cash account in the ERP. Run tests/flows/hr_setup first.")
    return str(found["default_cash_account_id"])


@pytest.fixture(scope="module")
def cost_center(hr_api, org) -> str:
    """A new employee has none assigned, so every payment names one."""
    found = ok(hr_api.get(f"{PAY}/loan/erp-cost-centers/", params={"company_id": org.company["id"]}), "Cost centers")
    rows = found.get("cost_centers") or []
    if not rows:
        pytest.skip("The test company has no cost center in the ERP. Run tests/flows/hr_setup first.")
    return str(rows[0]["id"])


@pytest.mark.usefixtures("frontend")  # every step, so pytest keeps them in order
class TestLoanSettlement:
    state: dict = {}

    @_case(1, "An employee's loan is approved and paid out in cash")
    def test_01_a_loan_is_paid_out(self, people, approvals, hr_api, org, cash_account, cost_center):
        kind = lookup(hr_api, f"{PAY}/loan-types/fetch-all/", "SQA Staff Loan", company_id=org.company["id"])
        borrower, signatory = people.hire("employee"), people.hire("md", employee_last_name="Director")
        people.grant(borrower.employee_id, ["my-loans"], ("view", "create", "submit"))
        people.grant(signatory.employee_id, ["loan-management", "loan-repayments"], ("view", "approve", "reject"))
        today = date.today()
        loan = ok(borrower.api.post(f"{PAY}/loan/employee/create/", json_body={
            "loan_type": kind["id"], "loan_amount": str(LENT), "interest_rate": "5", "loan_date": today.isoformat(),
            "repayment_start_date": (today + timedelta(days=35)).isoformat(), "total_installments": 6,
            "reason": "SQA loan settlement flow"}), "Ask for a loan", 200, 201)
        loan = loan.get("data", loan)
        ok(approvals.submit("employee_loan", lambda: borrower.api.post(f"{PAY}/loan/employee/{loan['id']}/submit/"),
                            signatory), "Submit the loan", 200, 201)
        url = f"{PAY}/loan/{loan['id']}/detail/"
        _approve(signatory, url)
        sign.wait_for(lambda: ok(hr_api.get(url), "Read the loan"), "status", "Approved", timeout=90)
        ok(hr_api.post(f"{PAY}/loan/{loan['id']}/disburse/", json_body={
            "payment_method": "CASH", "erp_cash_account_id": cash_account,
            "erp_cost_center_id": cost_center, "disbursement_date": today.isoformat()}), "Pay the loan out", 200, 201)
        self.state.update(loan=loan["id"], borrower=borrower, signatory=signatory, cash=cash_account, cost=cost_center)

    @_case(2, "The quote shows what is owed; amounts that make no sense are refused")
    def test_02_quote_and_validation(self):
        borrower, loan = self.state["borrower"], self.state["loan"]
        quote = ok(borrower.api.get(f"{MINE}/quote/", params={"loan_id": loan}), "Quote")
        assert quote["can_settle"] is True
        assert Decimal(quote["principal_outstanding"]) == LENT
        assert Decimal(quote["payoff"]) == LENT + Decimal(quote["interest_due"])
        base = {"loan": loan, "settlement_type": "PARTIAL", "settlement_date": date.today().isoformat()}
        for amount in ("0", "-5", "abc", "999999"):
            refused = borrower.api.post(f"{MINE}/create/", json_body={**base, "amount": amount})
            assert refused.status_code == 400, f"Amount {amount!r} was accepted: {refused.text[:300]}"

    @_case(3, "The employee saves a part payment; a second open one is refused")
    def test_03_employee_drafts(self):
        borrower, loan = self.state["borrower"], self.state["loan"]
        body = {"loan": loan, "settlement_type": "PARTIAL", "amount": str(PART), "reason": "SQA part payment",
                "settlement_date": date.today().isoformat()}
        draft = ok(borrower.api.post(f"{MINE}/create/", json_body=body), "Save a settlement", 201)
        assert draft["status"] == "DRAFT" and Decimal(draft["amount"]) == PART
        second = borrower.api.post(f"{MINE}/create/", json_body=body)
        assert second.status_code == 400 and "open settlement" in second.text, second.text[:300]
        self.state["settlement"] = draft["id"]

    @_case(4, "Nobody else can see it, and the employee cannot record money on it")
    def test_04_access(self, people, admin_api):
        borrower, settlement = self.state["borrower"], self.state["settlement"]
        other = people.hire("employee")
        people.grant(other.employee_id, ["my-loans"], ("view",))
        seen = other.api.get(f"{MINE}/{settlement}/details/")
        assert seen.status_code in (400, 403, 404), f"Another employee read it: {seen.text[:300]}"
        listed = ok(other.api.get(f"{MINE}/fetch-all/"), "Another employee's list")
        assert all(row["id"] != settlement for row in listed["results"])
        money = {"payment_method": "CASH", "erp_cash_account_id": self.state["cash"],
                 "erp_cost_center_id": self.state["cost"]}
        refused = borrower.api.post(f"{HR}/{settlement}/receive/", json_body=money)
        assert refused.status_code == 403, f"The employee recorded money: HTTP {refused.status_code}"
        early = admin_api.post(f"{HR}/{settlement}/receive/", json_body=money)
        assert early.status_code == 400, f"Money was taken on a draft: {early.text[:300]}"

    @pytest.mark.nonblocking
    @_case(9, "The rebuilt Loan Repayments page lists the settlement and the open loan")
    def test_04b_screen(self, desk, credentials):  # noqa: F811
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        desk.page.wait_for_url(lambda url: "/auth/" not in url, timeout=45000)
        who = self.state["borrower"].employee_id
        for tab, part, text in (("settlements", "loan-settlements/fetch-all", "3,000"),
                                ("open-loans", "loan-repayments/open-loans", "12,000")):
            desk.open(f"loan/loan-repayments?tab={tab}", "Loan Repayments")
            desk.search(who, part)
            expect(desk.row(who)).to_contain_text(text)

    @_case(5, "The employee submits it and the signatory approves")
    def test_05_approval(self, approvals, admin_api):
        borrower, settlement = self.state["borrower"], self.state["settlement"]

        borrower.api.timeout = 90  # HRM itself gives up on the ERP after 45 s
        ok(approvals.submit("loan_settlement", lambda: borrower.api.post(f"{MINE}/{settlement}/submit/"),
                            self.state["signatory"]), "Submit the settlement")
        _approve(self.state["signatory"], f"{HR}/{settlement}/details/")
        sign.wait_for(lambda: ok(admin_api.get(f"{HR}/{settlement}/details/"), "Read"), "status", "Approved", timeout=90)

    @_case(6, "Finance records the cash: the balance drops and the repayment adds up")
    def test_06_receive(self, admin_api):
        settlement, loan = self.state["settlement"], self.state["loan"]
        money = {"payment_method": "CASH", "erp_cash_account_id": self.state["cash"],
                 "erp_cost_center_id": self.state["cost"], "expected_received": "0"}
        too_much = admin_api.post(f"{HR}/{settlement}/receive/", json_body={**money, "amount": str(PART + 1)})
        assert too_much.status_code == 400, f"More than asked was accepted: {too_much.text[:300]}"
        done = ok(admin_api.post(f"{HR}/{settlement}/receive/", json_body={**money, "amount": str(PART)}), "Receive")
        assert done["status"] == "COMPLETED" and Decimal(done["amount_received"]) == PART, done["status"]
        row = ok(admin_api.get(f"{REPAID}/browse/", params={"loan_id": loan}), "Repayments")["results"][0]
        principal, interest = Decimal(row["principal_amount"]), Decimal(row["interest_amount"])
        assert row["source"] == "SETTLEMENT" and row["settlement_id"] == settlement
        assert principal + interest == PART, f"{principal} + {interest} is not {PART}"
        assert Decimal(row["balance_after"]) == LENT - principal
        assert row["voucher"], "The money was received with no ERP voucher."
        self.state["receipt"] = done["receipts"][0]["id"]

    @_case(7, "The repayments tab shows the money received")
    def test_07_screen_repayments(self, desk):  # noqa: F811
        who = self.state["borrower"].employee_id
        desk.open("loan/loan-repayments?tab=repayments", "Loan Repayments")
        desk.search(who, "loan-repayments/browse")
        expect(desk.row(who)).to_contain_text("3,000")

    @_case(8, "Voiding the payment needs a reason and gives the balance back")
    def test_08_void(self, admin_api):
        settlement, loan = self.state["settlement"], self.state["loan"]
        url = f"{HR}/{settlement}/receipts/{self.state['receipt']}/void/"
        assert admin_api.post(url, json_body={}).status_code == 400, "Voided with no reason."
        ok(admin_api.post(url, json_body={"reason": "SQA flow: undo"}), "Void the payment")
        quote = ok(admin_api.get(f"{HR}/quote/", params={"loan_id": loan}), "Quote")
        assert Decimal(quote["principal_outstanding"]) == LENT, "The balance did not come back."
        ok(admin_api.post(f"{HR}/{settlement}/cancel/", json_body={"reason": "SQA flow: done"}), "Cancel")

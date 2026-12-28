"""HR setup 10, Accounting: what the ERP needs before a payroll run, and a cost center for every employee."""

from __future__ import annotations

import pytest

from core.payroll_books import PayrollBooks
from core.test_meta import flow_case


def _case(n: int, title: str):
    return flow_case(
        tc_id=f"HRS-ACC-{n:02d}", title=title, layer="BF", module="Payroll accounting", submodule="HR setup flow",
        severity="Critical", description=title, expected=title, api_endpoint="/api/accounting/",
        preconditions=("The test company has reached the ERP.",),
        steps=("The ERP setup is created where missing, then read back.",),
    )


@pytest.fixture(scope="module")
def books(approvals, org) -> PayrollBooks:
    return PayrollBooks(approvals.erp, org, approvals.company)


@_case(1, "Payroll accounting is configured and ready to pay")
def test_accounting_is_configured(books):
    books.ensure()
    books.assign_cost_center()  # an employee without one keeps the books "not configured"
    verdict = books.status()
    assert verdict["configured"] and verdict["disbursement_ready"], f"Still not ready: {verdict}"


@_case(2, "Every employee has a cost center")
def test_every_employee_has_a_cost_center(books):
    books.assign_cost_center()
    left = books.status()["unassigned_employees"]
    assert not left, f"Without a cost center: {left}"

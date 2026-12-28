"""Flow 5, My Loans: the employee asks for a loan of the kept loan type."""

from __future__ import annotations

from datetime import date, timedelta

from . import sign
from .flow import PAY, Request, lookup, request_flow

LOAN_TYPE = "SQA Staff Loan"


def _prepare(ctx):
    lookup(ctx.hr_api, f"{PAY}/loan-types/fetch-all/", LOAN_TYPE, company_id=ctx.org.company["id"])


def _file(desk, ctx, second):
    form = desk.form("Apply for a Loan")
    desk.choose(form, "Loan Type", LOAN_TYPE)
    desk.fill(form, "Loan Amount", "12000")
    desk.pick_date(form, "Application Date", date.today())
    desk.fill(form, "Total Installments (Months)", "6")
    desk.pick_date(form, "Repayment Start Date", date.today() + timedelta(days=35))
    form.get_by_placeholder("Please Specify Why").fill("SQA flow: loan request")
    return sign.save_confirmed(desk, form, "Submit Loan Application", f"{PAY}/loan/employee/create/")


TestLoan = request_flow(Request(
    code="LON", module="Loan", name="loan", task="employee_loan",
    my_route="loan/my-loans", my_heading="My Loans", hr_route="loan/loan-management",
    mine=PAY + "/loan/employee/{pk}/details/", managed=PAY + "/loan/{pk}/detail/",
    features=("my-loans",), file=_file, prepare=_prepare,
    repair=lambda body: {**body, "reason": body.get("remarks") or "SQA flow: loan request"},
    defect="Known defect: the reason is mandatory (`reason`), but the loan form sends the text as `remarks`."))

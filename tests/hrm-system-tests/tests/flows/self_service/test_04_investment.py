"""Flow 4, My Investment Requests: the employee declares an investment."""

from __future__ import annotations

from datetime import date

from .flow import EMP, Request, request_flow

MINE = f"{EMP}/employee-investment-requests"


def _file(desk, ctx, second):
    form = desk.form("Create Investment Request")
    desk.choose(form, "Investment Type", "Stocks (Equities)")  # the fiscal year is preset
    desk.pick_date(form, "Investment Date", date.today())
    desk.fill(form, "Investment Amount", "8500" if second else "7500")
    return desk.save(form, "Submit Request", f"{MINE}/create/")


TestInvestment = request_flow(Request(
    code="INV", module="Investment", name="investment", task="employee_investment",
    fresh=True,  # an earlier run's request would block the next one
    my_route="investment/my-investment-requests", my_heading="My Investment Requests",
    hr_route="investment/employee-investment-management",
    mine=MINE + "/{pk}/details/", managed=f"{EMP}/employee-investment-management/{{pk}}/details/",
    features=("employee-investment-request",), file=_file, status="declaration_status"))

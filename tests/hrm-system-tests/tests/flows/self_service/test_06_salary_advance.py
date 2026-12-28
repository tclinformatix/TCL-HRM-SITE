"""Flow 6, My Advances: the employee asks for a salary advance, repaid from this month's pay period."""

from __future__ import annotations

from datetime import date

from . import sign
from .flow import PAY, Request, assign_salary, lookup, request_flow

PERIOD = f"SQA {date.today():%B %Y}"
MINE = f"{PAY}/salary-advances/employee"


def _prepare(ctx):
    assign_salary(ctx)
    lookup(ctx.hr_api, f"{PAY}/pay-periods/fetch/", PERIOD, company_id=ctx.org.company["id"])


def _file(desk, ctx, second):
    form = desk.form("Apply for an Advance")
    desk.choose(form, "Repaid From (Pay Period)", PERIOD)
    desk.pick_date(form, "Advance Date", date.today())
    form.get_by_placeholder("0.00").fill("3000")
    form.get_by_placeholder("Briefly Explain Why").fill("SQA flow: advance request")
    return sign.save_confirmed(desk, form, "Create Request", f"{MINE}/create/")


TestSalaryAdvance = request_flow(Request(
    code="ADV", module="Salary Advance", name="salary advance", task="salary_advance",
    my_route="salary/my-advances", my_heading="My Advances", hr_route="salary/salary-advance-management",
    mine=MINE + "/{pk}/fetch_advance/", managed=PAY + "/salary-advances/{pk}/fetch-advance/",
    features=("my-advances",), file=_file, prepare=_prepare))

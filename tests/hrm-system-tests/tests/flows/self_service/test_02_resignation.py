"""Flow 2, My Resignation Requests: the employee resigns under the kept notice policy."""

from __future__ import annotations

from datetime import date, timedelta

from .flow import EMP, Request, lookup, request_flow

MINE = f"{EMP}/employee-resignation-requests"
POLICY = "SQA Resignation Notice"


def _prepare(ctx):
    lookup(ctx.hr_api, f"{EMP}/company-resignation-policy-settings/fetch/", POLICY, company_id=ctx.org.company["id"])


def _file(desk, ctx, second):
    form = desk.form("Create Resignation Request")
    desk.choose(form, "Resignation Reason", "Personal Reasons")
    desk.choose(form, "Notice Period Policy", POLICY)
    desk.pick_date(form, "Notice Start Date", date.today() + timedelta(days=1))
    return desk.save(form, "Create Resignation", f"{MINE}/create/")


TestResignation = request_flow(Request(
    code="RSG", module="Offboarding", name="resignation", task="employee_resignation",
    my_route="offboarding/my-resignation-requests", my_heading="My Resignation Requests",
    hr_route="offboarding/employee-resignation-management",
    mine=MINE + "/{pk}/details/", managed=f"{EMP}/employee-resignation-management/{{pk}}/details/",
    features=("employee-resignation-request",), file=_file, prepare=_prepare, fresh=True))

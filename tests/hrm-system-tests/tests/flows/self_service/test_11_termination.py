"""Flow 11, Termination: HR ends an employee's service under the kept notice policy; signatories decide."""

from __future__ import annotations

from datetime import date, timedelta

from .flow import EMP, lookup
from .hr_flow import HrRequest, hr_request_flow

RECORDS = f"{EMP}/employee-termination-management"
POLICY = "SQA Termination Notice"


def _prepare(ctx):
    lookup(ctx.hr_api, f"{EMP}/company-termination-policy-settings/fetch/", POLICY, company_id=ctx.org.company["id"])


def _file(desk, ctx):
    form = desk.form("Create Termination Record")
    desk.choose(form, "Employee", ctx.staff.employee_id)
    desk.choose(form, "Termination Type", "End of Contract")
    desk.choose(form, "Termination Reason", "Contract Completion")
    desk.choose(form, "Initiated By", "HR Department")
    desk.choose(form, "Notice Period Policy", POLICY)
    desk.pick_date(form, "Notice Period Start Date", date.today() + timedelta(days=1))
    return desk.save(form, "Create Record", "employee-termination-management/create")


TestTermination = hr_request_flow(HrRequest(
    code="TRM", module="Offboarding", name="termination", task="employee_termination",
    route="offboarding/employee-termination-management", heading="Employee Termination Management",
    details=RECORDS + "/{pk}/details/", file=_file, prepare=_prepare,
    discard=lambda api, pk: api.patch(f"{RECORDS}/{pk}/cancel/", json_body={})))

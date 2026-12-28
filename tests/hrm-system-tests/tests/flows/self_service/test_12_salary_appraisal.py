"""Flow 12, Promotion and Appraisal: HR raises a salary change for an employee; signatories decide."""

from __future__ import annotations

import re
from datetime import date, timedelta

from .flow import assign_salary
from .hr_flow import HrRequest, hr_request_flow

RECORDS = "/api/salary_appraisal/hr-salary-appraisal"
STRUCTURE = "SQA Operator Structure"


def _file(desk, ctx):
    # "New ..." on the new frontend, "Create ..." on the old one
    form = desk.form(re.compile(r"^\s*(New|Create) Promotion \/ Appraisal\s*$", re.I))
    desk.choose(form, "Employee", ctx.staff.employee_id)
    desk.choose(form, "Final Salary Structure", STRUCTURE)
    desk.choose(form, "Final Designation", desk.org.designations["employee"]["title"])
    desk.choose(form, "Final Working Location", desk.org.location["name"])
    desk.choose(form, "Final Department", desk.org.department["name"])
    desk.fill(form, "Final Salary (৳)", "30000")
    desk.pick_date(form, "Effective From Date", date.today().replace(day=1) + timedelta(days=32))
    return desk.save(form, "Save as Draft", "appraisal")


TestAppraisal = hr_request_flow(HrRequest(
    code="APR", module="Salary appraisal", name="salary appraisal", task="salary_appraisal",
    route="salary-appraisal/hr-salary-appraisal", heading="Employee Promotion and Appraisals",
    details=RECORDS + "/{pk}/details/", status="approval_status", file=_file, prepare=assign_salary,
    discard=lambda api, pk: api.delete(f"{RECORDS}/{pk}/delete/")))

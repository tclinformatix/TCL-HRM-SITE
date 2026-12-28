"""Flow 3, My Salary Increment Requests: the employee asks for a 10% raise on their salary structure."""

from __future__ import annotations

from datetime import date

from .flow import Request, assign_salary, request_flow

MINE = "/api/salary_appraisal/salary-appraisal"
STRUCTURE = "SQA Operator Structure"


def _prepare(ctx):
    assign_salary(ctx)


def _file(desk, ctx, second):
    form = desk.form("New Increment Request")
    desk.fill(form, "Increment Percentage", "10")
    desk.choose(form, "Proposed Salary Structure", STRUCTURE)
    desk.choose(form, "Proposed Designation", desk.org.designations["employee"]["title"])
    desk.choose(form, "Proposed Working Location", desk.org.location["name"])
    desk.choose(form, "Proposed Department", "SQA Operations")
    first_of_next = date(date.today().year + date.today().month // 12, date.today().month % 12 + 1, 1)
    desk.pick_date(form, "Effective From Date", first_of_next)
    return desk.save(form, "Submit Request", f"{MINE}/create/")


TestSalaryIncrement = request_flow(Request(
    code="INC", module="Appraisal", name="salary increment", task="salary_increment_request",
    fresh=True,  # an earlier run's request would block the next one
    my_route="salary-appraisal/employee-salary-increment-request", my_heading="My Salary Increment Requests",
    hr_route="salary-appraisal/employee-salary-increment-management",
    mine=MINE + "/{pk}/details/", managed="/api/salary_appraisal/salary-increment-management/{pk}/details/",
    features=("employee-salary-increment-request",), file=_file, prepare=_prepare))

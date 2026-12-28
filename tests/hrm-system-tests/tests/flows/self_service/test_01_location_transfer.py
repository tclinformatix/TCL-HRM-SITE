"""Flow 1, My Working Location Transfer: the employee asks to move to the branch office; once both
layers approve a transfer due today, their working location changes."""

from __future__ import annotations

from datetime import date, timedelta

from core.people import ok

from . import sign
from .flow import EMP, Request, request_flow

MINE = f"{EMP}/employee-working-location-transfer-requests"
BRANCH = {"short_name": "SQABO", "location_type": "BRANCH", "location_id_prefix": "2",
          "address_line1": "House 2, Road 2, Banani", "city": "Dhaka", "country": "BD", "is_active": True}


def _prepare(ctx):
    """A second location to move to, kept in the test company. HR is given access to it: without
    that HR could neither read nor clean up an employee who moved there."""
    place = ctx.org._child("company_location", ctx.org.branch_name, BRANCH)
    ok(ctx.hr_api.post("/api/service_permission/user-extended-permission/assign/", json_body={
        "user_id": ctx.credentials[0], "company_ids": [ctx.org.company["id"]],
        "location_ids": [ctx.org.location["id"], place["id"]]}), "Give HR access to the branch office")
    ctx.data["branch"] = place


def _file(desk, ctx, second):
    form = desk.form("Create Working Location Transfer Request")
    desk.choose(form, "Destination Working Location", ctx.data["branch"]["name"])
    # The approved one is due today, so it is applied as soon as both layers approve.
    desk.pick_date(form, "Transfer Date", date.today() if second else date.today() + timedelta(days=7))
    form.get_by_placeholder("Explain Why You Are Requesting").fill("SQA flow: transfer to the branch")
    return desk.save(form, "Create Request", f"{MINE}/create/")


def _moved(ctx, pk):
    sign.wait_for(lambda: sign.details(ctx.staff, f"{MINE}/{pk}/details/"), "transfer_applied", "True")
    profile = ok(ctx.hr_api.get(f"{EMP}/{ctx.staff.employee_id}/detail/"), "Employee")
    assert ctx.data["branch"]["name"] in str(profile), "The approved transfer did not move the employee."


TestLocationTransfer = request_flow(Request(
    code="TRF", module="Employees", name="working location transfer", task="employee_working_location_transfer",
    fresh=True,  # an approval moves the person: never the shared .env employee
    my_route="employees/working-location-transfer-requests", my_heading="My Working Location Transfer Requests",
    hr_route="employees/employee-working-location-transfer-management",
    mine=MINE + "/{pk}/details/", managed=f"{EMP}/employee-working-location-transfer-management/{{pk}}/details/",
    features=("employee-working-location-transfer-request",), file=_file, prepare=_prepare, effect=_moved))

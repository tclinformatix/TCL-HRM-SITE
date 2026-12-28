"""Flow 8, My Regularization Request: the kept employee asks to have an absent day counted as present.

An absent or unmarked day is regularized. Where the nightly job has not left one, the admin records it."""

from __future__ import annotations

from datetime import date, timedelta

import pytest

from core.api_client import BackendApiClient
from core.config import account
from core.people import ok

from .flow import Request, request_flow

ATT = "/api/service_attendance"
MINE = f"{ATT}/my-regularization-request"


def _requested_days(ctx) -> set:
    """Days that already have a request (from an earlier run): the server takes one per day."""
    listed = ok(ctx.hr_api.get(f"{ATT}/employee-regularization/fetch-all/", params={
        "company_id": ctx.org.company["id"], "page_size": 100}), "Regularization requests")
    return {row["attendance_details"]["date"] for row in listed["results"]
            if row["employee_details"]["employee_id"] == ctx.staff.employee_id}


def _absent_day(ctx):
    used = _requested_days(ctx)
    for back in range(1, 31):
        day = date.today() - timedelta(days=back)
        if day.isoformat() in used:
            continue
        resp = ctx.staff.api.get(f"{MINE}/fetch-attendance/", params={
            "company_id": ctx.org.company["id"], "date": day.isoformat()})
        if resp.status_code != 200:
            continue
        record = resp.json()
        record = record.get("data", record)
        if str(record.get("status") or "").lower() in ("absent", "") and not record.get("is_regularized"):
            return day
    return None


def _record_blank_day(ctx):
    """A day with no status, on the latest working day that has no attendance yet. Everything HR enters is
    flagged as manual, which cannot be regularized; only the admin's plain record is not, and its status
    stays empty (the nightly job is the only source of an unflagged "absent")."""
    admin = BackendApiClient(ctx.hr_api.base_url, timeout=60)
    ok(admin.stay_signed_in(*account("ADMIN")), "Admin sign-in")
    refused = ""
    for back in range(1, 31):
        day = date.today() - timedelta(days=back)
        if day.weekday() in (4, 5):
            continue
        resp = admin.post(f"{ATT}/attendance-records/", json_body={
            "employee": ctx.staff.employee_id, "date": day.isoformat(), "status": "absent",
            "check_in_method": "manual", "check_out_method": "manual",
            "check_in_location": "SQA test", "check_out_location": "SQA test"})
        if resp.status_code in (200, 201):
            return
        refused = f"HTTP {resp.status_code} {resp.text[:300]}"
    pytest.fail(f"No free day to record in the last 30: {refused}")


def _prepare(ctx):
    ctx.data["day"] = _absent_day(ctx)
    if ctx.data["day"] is None:
        _record_blank_day(ctx)
        ctx.data["day"] = _absent_day(ctx)
    assert ctx.data["day"], "A day was recorded, but the employee's own page offers nothing to regularize."


def _file(desk, ctx, second):
    form = desk.form("New Request")
    desk.pick_date(form, "Date", ctx.data["day"])
    desk.choose(form, "Requested Status", "Present")
    form.locator("input[type=time]").nth(0).fill("09:00")
    form.locator("input[type=time]").nth(1).fill("17:00")
    form.get_by_placeholder("Enter Reason For Regularization").fill("SQA flow: I was in the office")
    return desk.save(form, "Submit Request", f"{MINE}/create/")


def _counted(ctx, pk):
    record = ok(ctx.staff.api.get(f"{MINE}/fetch-attendance/", params={
        "company_id": ctx.org.company["id"], "date": ctx.data["day"].isoformat()}), "The regularized day")
    assert str(record.get("data", record)["status"]).lower() == "present", f"The day is not counted: {record}"


TestRegularization = request_flow(Request(
    code="REG", module="Attendance", name="regularization", task="attendance_regularization_request",
    my_route="attendance/my-regularization-request", my_heading="My Regularization Request",
    hr_route="attendance/employee-regularization",
    mine=MINE + "/{pk}/details/", managed=ATT + "/employee-regularization/{pk}/details/",
    features=("attendance-regularization-request",), file=_file, prepare=_prepare, effect=_counted, kept=True))

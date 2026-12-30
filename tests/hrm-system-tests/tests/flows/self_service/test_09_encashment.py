"""Flow 9, My Encashment Requests: the kept employee cashes in one day of earned leave.

Earned leave comes only from attendance: HR records worked days until the policy allows encashing one."""

from __future__ import annotations

from datetime import date, timedelta

import pytest

from core.people import ok

from .flow import Request, ensure_attendance_settings, request_flow, rows

LEAVE = "/api/service_leave_management"
MINE = f"{LEAVE}/leave-encashment-requests"
POLICY = {"leave_type": "SQA Earned Leave", "leave_days_per_year": 10, "include_earned_leave": True,
          "employee_eligibilty": 0, "encashment_requests_per_year": 365, "number_of_days": 1,
          "leave_earned_for_number_of_days": 1, "encashment_policy": "50", "max_earned_leave_balance": 40,
          "max_carry_forward_percentage": 0, "is_department_lead_first_signatory": False,
          "is_line_manager_first_signatory": False, "is_paid": True, "is_active": True}


def _prepare(ctx):
    company = ctx.org.company["id"]
    policies = rows(ok(ctx.hr_api.get(f"{LEAVE}/leave-policies/fetch/", params={
        "company_id": company, "page_size": 100}), "Policies"))
    policy = next((p for p in policies if p.get("leave_type") == POLICY["leave_type"]), None)
    if policy is None:
        ok(ctx.hr_api.post(f"{LEAVE}/leave-policies/create/", json_body={"company": company, **POLICY}),
           "Create the earned leave policy")
    else:
        ok(ctx.hr_api.patch(f"{LEAVE}/leave-policies/{policy['id']}/update/", json_body={
            key: POLICY[key] for key in ("leave_type", "number_of_days", "encashment_requests_per_year")}), "Update the policy")

    # a run that stopped before submitting leaves a Draft, and a Draft disables the whole form
    for request in rows(ok(ctx.staff.api.get(f"{MINE}/fetch/", params={"page_size": 100}), "My requests")):
        if str(request.get("status", "")).lower() == "draft":
            ok(ctx.staff.api.patch(f"{MINE}/{request['id']}/cancel/", json_body={}), "Cancel a leftover Draft")

    def encashable():
        return ok(ctx.staff.api.get(f"{MINE}/utils/", params={"encashable": "true"}), "Encashable balance")["encashable"]

    ensure_attendance_settings(ctx)
    state = encashable()
    for back in range(1, 15):
        if state["can_encash"]:
            break
        day = date.today() - timedelta(days=back)
        if day.weekday() in (4, 5):
            continue
        resp = ctx.hr_api.post("/api/service_attendance/manual-attendance/create/", json_body={
            "company_id": company, "employee_id": ctx.staff.employee_id, "date": day.isoformat(),
            "check_in_time": "09:00:00", "check_out_time": "17:00:00", "status": "present"})
        if resp.status_code in (200, 201):  # a day already recorded is refused; try the one before
            state = encashable()
    if not state["can_encash"]:  # no API can start the nightly job, so this is not a fault to report
        pytest.skip("Worked days are recorded, but earned leave is credited only by the nightly job (23:59): "
                    "run this again tomorrow. " + " ".join(state["reasons"]))


def _file(desk, ctx, second):
    form = desk.form("Create Encashment Request")
    desk.fill(form, "Number of Days Requested", "1")
    form.get_by_placeholder("Add Any Specific Comments").fill("SQA flow: encash one day")
    return desk.save(form, "Create Request", f"{MINE}/create/")


TestEncashment = request_flow(Request(
    code="ENC", module="Leave", name="leave encashment", task="leave_encashment",
    my_route="leave-management/my-encashment-requests", my_heading="My Encashment Requests",
    hr_route="leave-management/employee-encashment",
    mine=MINE + "/{pk}/details/", managed=LEAVE + "/leave-encashment-management/{pk}/details/",
    features=("employee-encashment",), file=_file, prepare=_prepare, kept=True))

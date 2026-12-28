"""Flow 1, Attendance: HR sets the rules, the work shift and the holidays, records a day's attendance,
sees it in the records, and looks at the regularization requests."""

from __future__ import annotations

import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok
from core.waits import wait_for_idle_ui

from .conftest import step
from .desk import find

ATT = "/api/service_attendance"
SHIFT = {"name": "SQA Day Shift", "start": "09:00", "end": "17:00", "break": "60", "grace": "15"}
WORKING_DAYS = ("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday")
HOLIDAY = "SQA Victory Day"


# A paid payroll run locks its month, and the payroll cycle flow pays every month from December 2026.
UNLOCKED_DAY = date(2026, 11, 30)

def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-ATT-{n:02d}", title, module="Attendance", route=route, endpoint=endpoint)


@pytest.mark.hr_setup
class TestAttendanceSetup:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "Attendance settings: 8 hours, Sunday to Thursday, manual tracking", "/attendance/attendance-settings",
           f"PUT {ATT}/attendance-settings/")
    def test_02_attendance_settings(self, desk):
        desk.open("attendance/attendance-settings", "Attendance Settings")
        # a company with no settings yet offers to set them up; one that has them offers to edit
        first_time = desk.button("Configure Attendance Settings").is_visible()
        form = desk.form("Configure Attendance Settings" if first_time else "Edit Settings")
        desk.fill(form, "Standard Work Hours", "8")
        desk.tab(form, "Working Days & Track")
        for day in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"):
            desk.tick(form, day, day in WORKING_DAYS)
        desk.tick(form, "Manual", True)
        desk.save(form, "Create Settings" if first_time else "Update Settings", "attendance-settings")

        saved = ok(desk.api.get(f"{ATT}/attendance-settings/get-attendance-settings/", params={"company_id": desk.company_id}),
                   "Attendance settings")
        text = str(saved)
        assert all(day in text for day in WORKING_DAYS) and "manual" in text.lower(), f"Not saved as set: {text[:400]}"
        expect(desk.page.get_by_text(re.compile(r"Sunday, Monday, Tuesday, Wednesday, Thursday"))).to_be_visible()

    @_case(3, "Work shift 'SQA Day Shift' 09:00-17:00 exists and its form shows what is stored", "/attendance/workshifts",
           f"POST {ATT}/workshifts/create/")
    def test_03_work_shift(self, desk):
        desk.open("attendance/workshifts", "Workshifts")
        url = f"{ATT}/workshifts/fetch-all/"
        existing = find(desk.api, url, lambda r: r.get("name") == SHIFT["name"] or r.get("shift_name") == SHIFT["name"],
                        company_id=desk.company_id)
        if existing is None:
            form = desk.form("Create Work Shift")
            desk.choose(form, "Location", desk.org.location["name"])
            desk.choose(form, "Department", desk.org.department["name"])
            desk.fill(form, "Shift Name", SHIFT["name"])
            desk.fill(form, "Start Time", SHIFT["start"])
            desk.fill(form, "End Time", SHIFT["end"])
            desk.fill(form, "Break Duration (Minutes)", SHIFT["break"])
            desk.fill(form, "Grace Period (Minutes)", SHIFT["grace"])
            desk.save(form, "Create Work Shift", "workshifts")
            desk.open("attendance/workshifts", "Workshifts")  # staging stays on the new shift's details
        else:
            desk.search(SHIFT["name"], "workshifts/fetch-all")
            desk.row_action(SHIFT["name"], "View Details")
            expect(desk.page.get_by_text("60 minutes")).to_be_visible()
            expect(desk.page.get_by_text("15 minutes")).to_be_visible()
            desk.press("Actions")
            desk.page.locator(".dropdown-menu.show").get_by_text("Edit Record").first.click()
            form = desk.page.locator(".modal.show").last
            expect(form).to_be_visible()
            assert desk.value(form, "Shift Name") == SHIFT["name"]
            assert desk.value(form, "Start Time").startswith(SHIFT["start"]), "The form does not show the saved start time."
            assert desk.value(form, "Break Duration (Minutes)") == SHIFT["break"]
            assert desk.value(form, "Grace Period (Minutes)") == SHIFT["grace"]
            desk.save(form, "Save Changes", "workshifts")
            desk.open("attendance/workshifts", "Workshifts")
        shift = find(desk.api, url, lambda r: (r.get("name") or r.get("shift_name")) == SHIFT["name"], company_id=desk.company_id)
        assert shift is not None, "The work shift is not stored."
        desk.state["shift"] = shift
        desk.search(SHIFT["name"], "workshifts/fetch-all")
        expect(desk.row(SHIFT["name"])).to_contain_text("09:00")

    @_case(4, f"Company holiday '{HOLIDAY}' on 16 December exists", "/attendance/holiday", f"POST {ATT}/company-holiday/create/")
    def test_04_holiday(self, desk):
        day = date(date.today().year, 12, 16)
        desk.open("attendance/holiday", "Holiday")
        url = f"{ATT}/company-holiday/fetch-all/"
        existing = find(desk.api, url, lambda r: r.get("name") == HOLIDAY, company_id=desk.company_id)
        if existing is None:
            form = desk.form("Add Holiday")
            desk.fill(form, "Holiday Name", HOLIDAY)
            desk.pick_date(form, "Start Date", day)
            desk.pick_date(form, "End Date", day)
            desk.fill(form, "Description", "Set up by the SQA HR setup flow.")
            desk.save(form, "Create Holiday", "company-holiday")
        holiday = find(desk.api, url, lambda r: r.get("name") == HOLIDAY, company_id=desk.company_id)
        assert holiday is not None and str(holiday.get("date", "")).startswith(day.isoformat()), f"Holiday not stored: {holiday}"
        desk.search(HOLIDAY, "company-holiday/fetch-all")
        expect(desk.row(HOLIDAY)).to_be_visible()

    @_case(5, "HR marks a staff member Present 09:00-17:00 on a past working day", "/attendance/manual-attendance",
           f"POST {ATT}/manual-attendance/create/")
    def test_05_manual_attendance(self, desk, employee):
        day = UNLOCKED_DAY
        desk.state["day"] = day
        desk.open(f"attendance/manual-attendance?date={day.isoformat()}", "Manual Attendance")
        desk.search(employee.employee_id, "manual-attendance/list-employees")
        row = desk.row(employee.employee_id)
        row.click()  # the row turns into a form
        row.locator("div.form-control, [role=combobox]").first.click()
        desk.page.locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, [role="listbox"]:visible').last \
            .get_by_text("Present", exact=True).first.click()
        times = row.locator("input[type=time]")
        expect(times).to_have_count(2)
        times.nth(0).fill(SHIFT["start"])
        times.nth(1).fill(SHIFT["end"])
        row.get_by_placeholder(re.compile("Remarks")).fill("Marked by the SQA HR setup flow.")
        with desk.page.expect_response(lambda r: "manual-attendance/create" in r.url, timeout=45000) as answer:
            row.locator('[title="Save Changes"], [aria-label="Save Changes"]').or_(
                row.get_by_role("button", name=re.compile(r"^\s*Save", re.I))).first.click()
        assert answer.value.ok, f"Save: HTTP {answer.value.status} {answer.value.text()[:300]}"
        wait_for_idle_ui(desk.page)

        saved = ok(desk.api.get(f"{ATT}/manual-attendance/list-employees/", params={
            "company_id": desk.company_id, "date": day.isoformat(), "employee_id": employee.employee_id}), "Manual list")
        text = str(saved)
        assert "present" in text.lower() and "09:00" in text, f"Not stored as Present 09:00: {text[:400]}"

    @_case(6, "Attendance Records shows the day HR recorded", "/attendance/record-attendance",
           f"GET {ATT}/attendance-records/list-attendance-records/")
    def test_06_attendance_records(self, desk, employee):
        day = desk.state["day"]
        desk.open(f"attendance/record-attendance?date={day.isoformat()}", "Attendance Records")
        desk.search(employee.employee_id, "attendance-records/list-attendance-records")
        row = desk.row(employee.employee_id)
        expect(row).to_contain_text(re.compile("present", re.I))
        expect(row).to_contain_text("09:00")

    @_case(7, "HR opens Employee Regularization; the list loads", "/attendance/employee-regularization",
           f"GET {ATT}/employee-regularization/fetch-all/")
    def test_07_regularization_list(self, desk):
        with desk.page.expect_response(lambda r: "employee-regularization/fetch-all" in r.url) as answer:
            desk.open("attendance/employee-regularization", "Employee Regularization")
        assert answer.value.ok, f"List: HTTP {answer.value.status}"
        expect(desk.page.locator("table:visible tbody tr").first).to_be_visible()

    @_case(8, "An employee asks to regularize a day and HR sees the request", "/attendance/employee-regularization",
           f"POST {ATT}/employee-regularization/")
    def test_08_regularization_request(self, desk):
        pytest.skip("Only a day made from biometric punches (or the nightly absent job) can be regularized; "
                    "HR-entered days are already regularized and no API creates a punch day. Needs a seeded punch day.")

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()


def last_working_day() -> date:
    """The latest day before today that is a working day and not the SQA holiday."""
    day = date.today() - timedelta(days=1)
    while day.strftime("%A") not in WORKING_DAYS or (day.month, day.day) == (12, 16):
        day -= timedelta(days=1)
    return day

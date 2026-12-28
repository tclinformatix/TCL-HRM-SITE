"""Flow 7, Appraisal: HR sets the company appraisal policy, gives a staff member a salary,
then raises an increment and a promotion draft."""

from __future__ import annotations

import re
from datetime import date

import pytest
from playwright.sync_api import expect

from .conftest import step
from .kept import SAVE_EDIT
from .test_05_salary_setup import STRUCTURE

DEFECT_INCREMENT = ("Known defect: the salary increment form sends `employee_id=true` where the server expects "
                    "`employee=true`.")

APPRAISAL = "/api/salary-appraisal"


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-APR-{n:02d}", title, module="Appraisal", route=route, endpoint=endpoint)


def _next_month() -> date:
    today = date.today()
    return date(today.year + today.month // 12, today.month % 12 + 1, 1)


def _place(desk, form, structure_label: str, designation_label: str, location_label: str, department_label: str):
    """Where the raise puts the person: their own post, with the SQA salary structure."""
    desk.choose(form, structure_label, STRUCTURE)
    desk.choose(form, designation_label, desk.org.designations["employee"]["title"])
    desk.choose(form, location_label, desk.org.location["name"])
    desk.choose(form, department_label, desk.org.department["name"])


def _assign_salary(desk, person):
    """Raises and promotions start from a current salary, so the person needs a structure."""
    route = "employees/employee-salary-structures"
    desk.open(route, "Salary")
    form = desk.form("Create Employee Salary Structure")
    desk.choose(form, "Employee", person.employee_id)
    desk.choose(form, "Salary Structure", STRUCTURE)
    desk.save(form, "Assign Structure", "salary-structure")
    desk.open(route, "Salary")
    desk.search(person.employee_id, "salary-structure")
    expect(desk.row(person.employee_id)).to_contain_text(STRUCTURE)


@pytest.mark.hr_setup
class TestAppraisal:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "Company appraisal policy: 5% every January, on day 1",
           "/salary-appraisal/company-salary-appraisal-settings", "POST company-salary-appraisal-settings")
    def test_02_appraisal_setting(self, desk):
        route, heading = "salary-appraisal/company-salary-appraisal-settings", "Salary Appraisal Settings"
        desk.open(route, heading)
        company = desk.org.company["name"]
        if not desk.page.locator("table:visible tbody tr").filter(has_text=company).count():
            form, save = desk.form("Create Salary Appraisal Setting"), "Create Setting"
            desk.fill(form, "Appraisal Policy Percentage", "5")
            desk.choose(form, "Execution Month", "January")
            desk.fill(form, "Execution Day of Month", "1")
        else:
            form, save = desk.edit(company), SAVE_EDIT
            assert float(desk.value(form, "Appraisal Policy Percentage")) == 5, "The form does not show the saved percentage."
        desk.save(form, save, "salary-appraisal-settings")
        desk.open(route, heading)
        expect(desk.row(company)).to_contain_text("5")

    @_case(3, "Automated Salary Appraisals opens", "/salary-appraisal/automated-salary-appraisal")
    def test_03_automated_list(self, desk):
        desk.open("salary-appraisal/automated-salary-appraisal", "Automated Salary Appraisals")
        expect(desk.page.locator("table:visible tbody tr").first).to_be_visible()

    @_case(4, f"HR assigns the salary structure '{STRUCTURE}' to a staff member", "/employees/employee-salary-structures",
           "POST employee salary structure")
    def test_04_assign_salary(self, desk, employee):
        _assign_salary(desk, employee)

    @_case(5, "HR raises a 10% increment request and it is listed",
           "/salary-appraisal/employee-salary-increment-management", "POST salary increment")
    @pytest.mark.nonblocking  # step 6 hires its own person
    @pytest.mark.xfail(strict=True, reason=DEFECT_INCREMENT)
    def test_05_increment(self, desk, employee):
        route = "salary-appraisal/employee-salary-increment-management"
        desk.open(route, "Employee Salary Increment Management")
        form = desk.form("New Increment")
        desk.choose(form, "Employee", employee.employee_id)
        desk.fill(form, "Increment Percentage (%)", "10")
        _place(desk, form, "Salary Structure", "Designation", "Working Location", "Department")
        desk.pick_date(form, "Effective From Date", _next_month())
        desk.save(form, "Create Increment", "increment")
        desk.open(route, "Employee Salary Increment Management")
        desk.search(employee.employee_id, "increment")
        expect(desk.row(employee.employee_id)).to_contain_text("10")

    @_case(6, "HR saves a salary change as a draft and it is listed", "/salary-appraisal/hr-salary-appraisal",
           "POST hr salary appraisal")
    def test_06_promotion_draft(self, desk, people):
        person = people.hire("employee")  # a second person: the first already has an open request
        _assign_salary(desk, person)
        route, heading = "salary-appraisal/hr-salary-appraisal", "Employee Promotion and Appraisals"
        desk.open(route, heading)
        # "New ..." on the new frontend, "Create ..." on the old one
        form = desk.form(re.compile(r"^\s*(New|Create) Promotion \/ Appraisal\s*$", re.I))
        desk.choose(form, "Employee", person.employee_id)
        _place(desk, form, "Final Salary Structure", "Final Designation", "Final Working Location", "Final Department")
        desk.fill(form, "Final Salary (৳)", "30000")
        desk.pick_date(form, "Effective From Date", _next_month())
        desk.save(form, "Save as Draft", "appraisal")
        desk.open(route, heading)
        desk.search(person.employee_id, "appraisal")
        row = desk.row(person.employee_id)
        expect(row).to_contain_text(re.compile(r"30,?000"))
        expect(row).to_contain_text(re.compile("draft", re.I))

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

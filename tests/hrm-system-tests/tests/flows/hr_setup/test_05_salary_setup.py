"""Flow 5, Salary setup: grade, allowance, deduction, bonus, then a salary structure that uses them.

Employee Leave Management and Encashment Management are covered by the leave flow."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from .conftest import step
from .kept import keep

PAY = "/api/service_payroll"
GRADE, ALLOWANCE, DEDUCTION = "SQA Grade A", "SQA House Rent", "SQA Provident Fund"
BONUS, STRUCTURE = "SQA Festival Bonus", "SQA Operator Structure"


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-SAL-{n:02d}", title, module="Salary", route=route, endpoint=endpoint)


@pytest.mark.hr_setup
class TestSalarySetup:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, f"Salary grade '{GRADE}', 20000 to 40000", "/salary/salary-grades", f"POST {PAY}/salary-grades/")
    def test_02_grade(self, desk):
        keep(desk, route="salary/salary-grades", heading="Salary Grades", api=f"{PAY}/salary-grades",
             name=GRADE, name_field="Grade Name", opener="Create Salary Grade", create="Create Salary Grade",
             fields={"Minimum Salary (৳)": "20000", "Maximum Salary (৳)": "40000"})

    @_case(3, f"Allowance type '{ALLOWANCE}', 5000", "/salary/salary-allowance-type", f"POST {PAY}/allowance-types/")
    def test_03_allowance_type(self, desk):
        keep(desk, route="salary/salary-allowance-type", heading="Salary Allowance Types", api=f"{PAY}/allowance-types",
             name=ALLOWANCE, name_field="Allowance Name", opener="Create Salary Allowance Type", create="Create Allowance",
             fields={"Default Amount (৳)": "5000"})

    @_case(4, f"Deduction type '{DEDUCTION}', 1000", "/salary/salary-deduction-type", f"POST {PAY}/deduction-types/")
    def test_04_deduction_type(self, desk):
        keep(desk, route="salary/salary-deduction-type", heading="Salary Deduction Types", api=f"{PAY}/deduction-types",
             name=DEDUCTION, name_field="Deduction Name", opener="Create Salary Deduction Type", create="Create Deduction",
             fields={"Default Amount (৳)": "1000"})

    @_case(5, f"Bonus type '{BONUS}', 3000", "/salary/bonus-types", f"POST {PAY}/bonus-types/")
    def test_05_bonus_type(self, desk):
        keep(desk, route="salary/bonus-types", heading="Bonus Types", api=f"{PAY}/bonus-types",
             name=BONUS, name_field="Bonus Name", opener="Create Bonus Type", create="Create Bonus Type",
             fields={"Default Amount": "3000"})

    @_case(6, f"Salary structure '{STRUCTURE}': grade A, base 25000, with the allowance and deduction",
           "/salary/salary-structures", f"POST {PAY}/salary-structures/")
    def test_06_structure(self, desk):
        def pick(form):
            desk.choose(form, "Salary Grade", GRADE)
            desk.fill(form, "Base Salary", "25000")
            for kind, item in (("allowances", ALLOWANCE), ("deductions", DEDUCTION)):
                form.get_by_text(re.compile(rf"^Search (and select )?{kind}")).click()
                desk.page.get_by_text(item).locator("visible=true").first.click()
                form.get_by_text("Structure Name").click()  # closes the list

        record = keep(desk, route="salary/salary-structures", heading="Salary Structures", api=f"{PAY}/salary-structures",
                      name=STRUCTURE, name_field="Structure Name", opener="Create Salary Structure", create="Create Structure",
                      extra=pick)
        text = str(record)
        assert "25000" in text, f"Base salary not stored: {text[:500]}"
        assert record.get("allowances_count") and record.get("deductions_count"), f"Allowance or deduction not saved: {record}"

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

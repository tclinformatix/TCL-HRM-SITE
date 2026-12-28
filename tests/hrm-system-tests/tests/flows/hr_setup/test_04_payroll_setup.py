"""Flow 4, Payroll setup: HR configures payroll, opens this month's pay period and builds a payroll group.

Payment Method Management and Payroll Signatory are left out: HR gets "Access Denied" there."""

from __future__ import annotations

import calendar
import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok

from .conftest import step
from .desk import find

PAY = "/api/service_payroll"
GROUP = "SQA Operators"
GENDERS = ("male", "female", "other", "prefer_not_to_say")


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-PAY-{n:02d}", title, module="Payroll", route=route, endpoint=endpoint)


def _settings(desk) -> str:
    resp = desk.api.get(f"{PAY}/payroll-settings/company-payroll-settings/", params={"company_id": desk.company_id})
    return resp.text if resp.status_code == 200 else ""


@pytest.mark.hr_setup
class TestPayrollSetup:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "Payroll settings: monthly, fixed 30 days, payment on the 5th", "/payroll/payroll-settings",
           f"POST {PAY}/payroll-settings/")
    def test_02_payroll_settings(self, desk):
        configured = bool(_settings(desk))
        desk.open("payroll/payroll-settings", "Payroll Settings")
        desk.press("Edit Settings" if configured else "Configure Payroll Settings")
        form = desk.page.locator("body")  # the settings are edited on the page itself
        desk.fill(form, "Pay Period Start Day", "1")
        desk.fill(form, "Pay Period End Day", "30")
        desk.fill(form, "Default Payment Date", "5")
        desk.tick(form, "Use Fixed 30 Days (Standard month calculation)", True)
        desk.save(form, re.compile(r"^\s*(Save|Update|Create) Settings"), "payroll-settings")
        text = _settings(desk)
        assert text and re.search(r'"use_fixed_30_days"\s*:\s*true', text), f"Settings not stored: {text[:400]}"

    @_case(3, "This month's pay period exists", "/payroll/pay-period", f"POST {PAY}/pay-periods/")
    def test_03_pay_period(self, desk):
        start = date.today().replace(day=1)
        end = start.replace(day=calendar.monthrange(start.year, start.month)[1])
        name = f"SQA {start:%B %Y}"
        url = f"{PAY}/pay-periods/fetch/"

        def stored():
            return find(desk.api, url, lambda r: r.get("period_name", r.get("name")) == name, company_id=desk.company_id)

        desk.open("payroll/pay-period", "Pay Period")
        if stored() is None:
            form = desk.form("Create Pay Period")
            desk.fill(form, "Period Name", name)
            desk.pick_date(form, "Start Date", start)
            desk.pick_date(form, "End Date", end)
            desk.pick_date(form, "Payment Date", end + timedelta(days=5))
            desk.save(form, "Create", "pay-periods")
        assert stored() is not None, f"Pay period {name} is not stored."
        desk.open("payroll/pay-period", "Pay Period")  # saving can move the screen to the new period's page
        desk.search(name, "pay-periods/fetch")
        expect(desk.row(name)).to_be_visible()

    @_case(4, f"Payroll group '{GROUP}' holds the staff member", "/payroll/payroll-groups", f"POST {PAY}/payroll-groups/")
    def test_04_payroll_group(self, desk, employee):
        url = f"{PAY}/payroll-groups/fetch-all/"

        def stored():
            return find(desk.api, url, lambda r: r.get("name", r.get("group_name")) == GROUP, company_id=desk.company_id)

        desk.open("payroll/payroll-groups", "Payroll Groups")
        if stored() is None:
            form, save = desk.form("Create Group"), "Create Group"
            desk.fill(form, "Group Name", GROUP)
        else:  # kept group: this run's staff member replaces the cleaned-up one
            form, save = desk.edit(GROUP), re.compile(r"^\s*(Update|Save)")
        form.get_by_text("Select employees...").click()
        desk.page.get_by_placeholder(re.compile("Search By Name", re.I)).last.fill(employee.employee_id)
        desk.page.get_by_text(employee.employee_id).last.click()
        desk.save(form, save, "payroll-groups")
        group = stored()
        assert group is not None, "The payroll group is not stored."
        desk.open("payroll/payroll-groups", "Payroll Groups")
        expect(desk.row(GROUP)).to_contain_text(re.compile(r"\b[1-9]"))

    @_case(5, "A tax bracket exists for every gender and Tax Management opens", "/payroll/tax-management",
           f"POST {PAY}/tax-brackets/create/")
    def test_05_tax_management(self, desk):
        # A payroll run cannot be calculated without tax brackets. 0% keeps the run's amounts unchanged.
        def covered():
            body = ok(desk.api.get(f"{PAY}/tax-brackets/fetch-all/", params={
                "company_id": desk.company_id, "page_size": 100}), "Tax brackets")
            rows = body if isinstance(body, list) else body.get("results", body.get("data", []))
            return {r["gender"] for r in rows if str(r["company"]) == str(desk.company_id) and r["is_active"]}

        for gender in sorted(set(GENDERS) - covered()):
            ok(desk.api.post(f"{PAY}/tax-brackets/create/", json_body={
                "company": desk.company_id, "gender": gender, "bracket_name": f"SQA Tax Free ({gender})",
                "min_amount": "0", "tax_rate": "0", "effective_from": f"{date.today().year}-01-01",
                "is_active": True}), f"Create the {gender} tax bracket")
        assert covered() >= set(GENDERS), f"Tax brackets only for {sorted(covered())}"
        desk.open("payroll/tax-management", "Tax")
        expect(desk.page.get_by_text("Access Denied")).to_have_count(0)

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

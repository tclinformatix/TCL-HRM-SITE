"""
Every HRM page, opened by HR in the test company.

A page passes when it shows its content with no "Access Denied", crash or failed API
call, and its search box and export button (where it has them) work without an error.
ERP-only dashboards (finance, inventory, sales ...) are not HRM and are left out.
"""

from __future__ import annotations

import re

import pytest

from core.waits import wait_for_idle_ui

PAGES = {
    "dashboards": "workspace hr-dashboard hr-analytics payroll-analytics analytics approval-reports my-attendance-report",
    "employees": "add-employee employee-list employee-hierarchy employee-reports employee-salary-structures "
                 "employee-allowances employee-benefits employee-deductions employee-loan-request "
                 "employee-salary-advance-request employee-working-location-transfer-management "
                 "working-location-transfer-requests",
    "attendance": "attendance-reports attendance-settings employee-regularization holiday manual-attendance "
                  "my-regularization-request overtime record-attendance workshifts",
    "leave-management": "employee-encashment employee-leave-management leave-balance leave-policy leave-reports "
                        "my-encashment-requests my-leave-requests signatory-layers",
    "payroll": "bank-advice bank-advice-templates pay-period payroll-approval payroll-disbursement payroll-groups "
               "payroll-record-management payroll-reports payroll-run-management payroll-settings "
               "payroll-signatory tax-management",
    "salary": "bonus-records bonus-types early-payout-settings emergency-advance-payouts "
              "emergency-advance-payouts/reports employee-early-payouts my-advances my-early-payouts "
              "salary-advance-management salary-advance-reports salary-advance-settings salary-allowance-type "
              "salary-deduction-type salary-grades salary-structures",
    "loan": "loan-calculator loan-management loan-repayments loan-reports loan-settings loan-types my-loans",
    "offboarding": "employee-resignation-management employee-termination-management my-resignation-requests "
                   "resignation-policy termination-policy",
    "salary-appraisal": "automated-salary-appraisal company-salary-appraisal-settings "
                        "employee-salary-increment-management employee-salary-increment-request hr-salary-appraisal",
    "investment": "employee-investment-management my-investment-requests",
    "mess-fooding": "mess-fooding-config mess-fooding-management",
    "business-company": "company company-department company-department-type company-group company-location "
                        "company-relationship designation employee-id-settings industry",
    "permissions": "default-permissions employee-permissions employee-role-assign role-management role-permissions",
    "erp-signatory": "erp-signatory-engine erp-signatory-layers",
    "core-hr": "generate-documents",
    "": "notifications profile settings",
}
ROUTES = [f"{module}/{page}".strip("/") for module, pages in PAGES.items() for page in pages.split()]
# One critical page per area is tagged smoke, so the 10-minute tier checks that the main screens open.
SMOKE_ROUTES = {"dashboards/workspace", "employees/employee-list", "attendance/record-attendance",
                "leave-management/my-leave-requests", "payroll/payroll-run-management",
                "salary/salary-grades", "loan/loan-management", "permissions/role-management"}
# Product defects found by this sweep (strict xfail: red the day they are fixed, then delete the entry).
KNOWN_DEFECTS = {
    "payroll/payroll-approval": "calls an endpoint that does not exist (404) and shows Access Denied",
    "payroll/payroll-signatory": "calls an endpoint that does not exist (404) and shows Access Denied",
    "erp-signatory/erp-signatory-engine": "ERP answers 500 'You do not have access to this company'",
    "erp-signatory/erp-signatory-layers": "ERP answers 500 'You do not have access to this company'",
}


# Seen both failing and passing on staging, so passing does not turn the run red.
INTERMITTENT = {"erp-signatory/erp-signatory-layers"}


def _marks(route):
    marks = [pytest.mark.smoke] if route in SMOKE_ROUTES else []
    if route in KNOWN_DEFECTS:
        marks.append(pytest.mark.xfail(strict=route not in INTERMITTENT, reason=f"Known defect: {KNOWN_DEFECTS[route]}"))
    return pytest.param(route, marks=marks)


PARAMS = [_marks(r) for r in ROUTES]
BROKEN = re.compile(r"Access Denied|This page could not be found|Application error|Something went wrong|"
                    r"Unhandled Runtime Error")


@pytest.mark.parametrize("route", PARAMS)
def test_page(route, screens, hr, org):
    """The page opens, searches and exports with no error message, script error or failed request."""
    desk = screens.signed_in(hr, "hr")
    page, company = desk.page, org.company["id"]
    failed, crashed = [], []

    def on_response(r):
        if "/api/" in r.url and r.status >= 400 and r.request.method != "OPTIONS":
            failed.append(f"{r.status} {r.request.method} {r.url.split('/api/')[1][:90]}")

    def on_error(e):
        crashed.append(str(e)[:200])

    def check(after: str):
        wait_for_idle_ui(page)
        text = page.locator("body").inner_text()
        found = BROKEN.search(text)
        assert not found, f"{after}: the page says {found.group(0)!r}"
        assert not crashed, f"{after}: script error {crashed[:2]}"
        assert not failed, f"{after}: failed requests {failed[:4]}"

    page.on("response", on_response)
    page.on("pageerror", on_error)
    try:
        page.goto(f"{screens.frontend.url}/{route}?company={company}&company_id={company}")
        wait_for_idle_ui(page)
        page.wait_for_timeout(2500)  # charts and second requests start after the first paint
        check("On opening")
        assert "/auth/" not in page.url, "HR was sent back to sign-in."
        assert page.locator("table, form, .card, canvas, svg.apexcharts-svg, h1, h2, h3, h4").first.is_visible(), \
            "The page shows no content."

        search = page.get_by_placeholder(re.compile("search", re.I)).locator("visible=true")
        if search.count() > 1 or (search.count() and search.first.is_enabled()):
            box = search.last  # the first is the top bar's menu search
            if box.is_editable():
                box.fill("SQA")
                page.wait_for_timeout(2000)
                check("After searching")

        export = page.get_by_role("button", name=re.compile(r"^\s*(Export|Download)")).locator("visible=true")
        if export.count() and export.first.is_enabled():
            tray = page.locator("button.slide-dock-trigger[aria-expanded=false]")
            if tray.count() and tray.first.is_visible():  # the button may sit in the "More Actions" tray
                tray.first.click()
            export.first.click()
            page.wait_for_timeout(4000)
            check("After export")
    finally:
        page.remove_listener("response", on_response)
        page.remove_listener("pageerror", on_error)
        if page.locator(".modal.show").count():
            page.goto("about:blank")

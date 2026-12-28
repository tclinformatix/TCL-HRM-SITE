"""
The accounting a payroll run needs before the ERP lets it be finalized, approved and paid,
set up for the SQA test company only and reused on later runs.
"""

from __future__ import annotations

from datetime import date
from typing import Any, Dict, List

from .api_client import BackendApiClient
from .people import TestOrg, ok

ERP = "/api/accounting"

# config field -> (code, name, account type, normal balance)
ACCOUNTS = {
    "basic_salary_expense": ("5010", "SQA Basic Salary", "EXPENSE", "DEBIT"),
    "allowance_expense_default": ("5020", "SQA Allowances", "EXPENSE", "DEBIT"),
    "overtime_expense": ("5030", "SQA Overtime", "EXPENSE", "DEBIT"),
    "bonus_expense": ("5040", "SQA Bonus", "EXPENSE", "DEBIT"),
    "salary_payable": ("2010", "SQA Salary Payable", "LIABILITY", "CREDIT"),
    "tax_payable": ("2020", "SQA Payroll Tax", "LIABILITY", "CREDIT"),
    "other_deductions_payable_default": ("2030", "SQA Deductions", "LIABILITY", "CREDIT"),
    "employee_loan_receivable": ("1310", "SQA Employee Loans", "ASSET", "DEBIT"),
    "employee_advance": ("1320", "SQA Salary Advances", "ASSET", "DEBIT"),
    "loan_interest_income": ("4010", "SQA Loan Interest", "REVENUE", "CREDIT"),
    "default_cash_account": ("1010", "SQA Cash", "ASSET", "DEBIT"),
}


def _rows(body: Any) -> List[Dict[str, Any]]:
    if isinstance(body, dict):
        for key in ("results", "data", "entity_coa", "mother_coa"):
            if body.get(key):
                body = body[key]
                break
        else:
            return []
    return body


class PayrollBooks:
    def __init__(self, erp: BackendApiClient, org: TestOrg, company: str):
        self.erp, self.org, self.company = erp, org, company

    def _get(self, path: str, what: str, **params) -> Any:
        return ok(self.erp.get(f"{ERP}/{path}", params={
            "company_id": self.company, "company_uuid": self.company, "page_size": 100, **params}), what)

    def _post(self, path: str, what: str, body: Dict[str, Any]) -> Dict[str, Any]:
        made = ok(self.erp.post(f"{ERP}/{path}", json_body=body), what)
        return made.get("data", made)

    def _ensure(self, listing: str, create: str, match: Dict[str, Any], body: Dict[str, Any], what: str) -> Dict[str, Any]:
        found = next((r for r in _rows(self._get(listing, f"List {what}"))
                      if all(str(r.get(k)) == str(v) for k, v in match.items())), None)
        return found or self._post(create, f"Create {what}", {**match, **body, "company": self.company})

    def status(self) -> Dict[str, Any]:
        return self._get("payroll-accounting-config/config-status/", "Payroll accounting status")

    def ensure(self) -> Dict[str, Any]:
        """Create whatever is missing; returns the ERP's own verdict."""
        verdict = self.status()
        if verdict["configured"] and verdict["disbursement_ready"]:
            return verdict
        year = date.today().year
        currency = self._ensure("currencies/", "currencies/create-currency/", {"code": "BDT"},
                                {"name": "Taka", "symbol": "Tk", "precision": 2}, "currency")
        config = self.erp.get(f"{ERP}/configuration/{self.company}/get-config/")
        if config.status_code != 200:
            self._post("configuration/create-config/", "Accounting configuration", {
                "company": self.company, "coa_type": "SINGLE", "currency": currency["id"],
                "fiscal_year_start_month": 1, "fiscal_year_start_day": 1})
        fiscal = self._ensure("fiscal-year/", "fiscal-year/create-fiscal-year/", {"start_date": f"{year}-01-01"},
                              {"end_date": f"{year}-12-31", "is_active": True}, "fiscal year")
        if not _rows(self._get("fiscal-period/", "List periods", fiscal_year=fiscal["id"])):
            self._post("fiscal-period/create-fiscal-period/", "Fiscal period", {
                "company": self.company, "fiscal_year": fiscal["id"], "name": f"SQA {year}",
                "start_date": f"{year}-01-01", "end_date": f"{year}-12-31", "status": "OPEN"})

        chosen: Dict[str, Any] = {}
        for field, (code, name, kind, side) in ACCOUNTS.items():
            chosen[field] = self._ensure("account/get-accounts/", "account/create-account/", {"name": name},
                                         {"code": code, "account_type": kind, "normal_balance": side}, name)["id"]
        for field, name, category in (("payroll_journal", "SQA Payroll Journal", "PAYROLL"),
                                      ("disbursement_journal", "SQA Salary Payments", "CASH")):
            chosen[field] = self._ensure("journal/fetch-journals/", "journal/create-journal/", {"name": name},
                                         {"category": category, "default_currency": currency["id"],
                                          "allow_manual": True}, name)["id"]

        kind = self._ensure("cost-center-type/fetch/", "cost-center-type/create/", {"type_name": "SQA Cost Center"},
                            {}, "cost center type")
        centre = self._ensure("cost-center/fetch/", "cost-center/create/", {"cost_center_name": "SQA Cost Center"},
                              {"short_name": "SQACC", "is_active": True, "cost_center_type": kind["id"]}, "cost center")
        chosen["default_cost_center"] = centre["id"]
        self._post("payroll-accounting-config/set-config/", "Payroll accounting configuration",
                   {"company": self.company, "company_id": self.company, **chosen})
        return self.status()

    def assign_cost_center(self) -> int:
        """Charge every employee who has none to the test cost center. The ERP holds no locations, so a
        cost center cannot be found through the employee's location and each one is named directly."""
        unassigned = self.status()["unassigned_employees"]
        if unassigned:
            centre = next(r for r in _rows(self._get("cost-center/fetch/", "List cost centers"))
                          if r["cost_center_name"] == "SQA Cost Center")
            self._post("payroll-employee-cost-center/bulk-assign/", "Assign cost centers", {
                "company": self.company,
                "assignments": [{"employee": e["employee_id"], "cost_center": centre["id"]} for e in unassigned]})
        return len(unassigned)

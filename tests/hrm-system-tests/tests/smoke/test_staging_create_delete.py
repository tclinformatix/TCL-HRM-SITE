"""
Can HR save, read back, change and delete a record? Each test removes what it created.

    $env:FLOW_SMOKE_WRITES="1"; python -m pytest -m smoke_crud

Only payroll setup records that no employee uses, saved as INACTIVE, inside the permanent test company
(or the company named in FLOW_COMPANY_ID).
The backend really deletes these, but its audit history keeps a line for each create, change and delete.
It never creates a company: without the test company the tests are skipped.
"""

from __future__ import annotations

import os
import secrets
from typing import Any, Dict

import pytest

from core.people import ORG_NAME, ok
from core.test_meta import flow_case

pytestmark = pytest.mark.smoke_crud

BASE = "/api/service_payroll"
PREFIX = "SQASmoke"

# path, name field, the other fields a create needs
RECORDS: Dict[str, tuple] = {
    "salary-grades": ("grade_name", {"min_salary": "1000.00", "max_salary": "2000.00"}),
    "allowance-types": ("allowance_name", {"calculation_type": "FIXED", "default_amount": "100.00",
                                           "is_mandatory": False}),
    "deduction-types": ("deduction_name", {"category": "OTHER", "calculation_type": "FIXED",
                                           "default_amount": "100.00", "is_mandatory": False}),
    "bonus-types": ("bonus_name", {"calculation_type": "FIXED", "default_amount": "100.00"}),
    "loan-types": ("loan_name", {"max_loan_calculation_type": "FIXED", "max_loan_amount": "1000.00",
                                 "max_repayment_period_months": 6, "repayment_type": "MONTHLY"}),
    "payroll-groups": ("name", {}),
}


@pytest.fixture(scope="module")
def test_company_id(hr_api, credentials) -> int:
    """FLOW_COMPANY_ID when set, else the test company, and only when the HR account may write to it."""
    chosen = os.getenv("FLOW_COMPANY_ID")
    if chosen:
        return int(chosen)
    listed = ok(hr_api.get("/api/business_company/company/fetch-all/",
                           params={"page_size": 100, "search": ORG_NAME}), "Companies")
    ids = [c["id"] for c in listed["results"] if c["name"] == ORG_NAME and c.get("status") == "ACTIVE"]
    if not ids:
        pytest.skip(f"No active company named {ORG_NAME!r}. These tests never create a company.")
    scope = ok(hr_api.get(f"/api/service_permission/user-extended-permission/by-user/{credentials[0]}/"),
               "Read company access")
    if min(ids) not in {company for row in scope for company in row["companies"]}:
        pytest.skip(f"The HR account has no access to {ORG_NAME!r} (id {min(ids)}). Give it access, "
                    "or set FLOW_COMPANY_ID to a company these records may be saved in.")
    return min(ids)


def _read(api, path: str, record_id: int, company_id: int, name: str):
    """The saved record, or None when the backend no longer has it."""
    if path == "salary-grades":  # no details endpoint: find it in the list
        listed = ok(api.get(f"{BASE}/{path}/fetch-all/", params={"company_id": company_id, "search": name}), path)
        return next((row for row in listed["results"] if row["id"] == record_id), None)
    detail = f"{BASE}/{path}/{record_id}/" + ("" if path == "payroll-groups" else "details/")
    resp = api.get(detail)
    return resp.json() if resp.status_code == 200 else None


@flow_case(tc_id="SMK-101", title="HR creates, reads, changes and deletes a payroll setup record", layer="B",
           module="Smoke", submodule="Create and delete", severity="Critical",
           description="One full round trip per record type, leaving no record behind.",
           expected="Each step succeeds, and after the delete the record cannot be read.")
@pytest.mark.parametrize("path", RECORDS)
def test_create_read_change_delete(hr_api, test_company_id, path):
    name_field, extra = RECORDS[path]
    name = f"{PREFIX} {secrets.token_hex(4)}"
    body: Dict[str, Any] = {"company": test_company_id, name_field: name, "is_active": False,
                            "description": "smoke test, safe to delete", **extra}
    created = ok(hr_api.post(f"{BASE}/{path}/create/", json_body=body), f"Create {path}")
    record = f"{BASE}/{path}/{created['id']}"
    try:
        read = _read(hr_api, path, created["id"], test_company_id, name)
        assert read, f"{path} id {created['id']} was saved but cannot be read."
        assert read[name_field] == name, f"Saved {name_field} is {read[name_field]!r}, sent {name!r}"
        ok(hr_api.patch(f"{record}/update/", json_body={"description": "changed by smoke test"}), f"Change {path}")
        changed = _read(hr_api, path, created["id"], test_company_id, name)
        assert changed and changed["description"] == "changed by smoke test", f"The change to {path} was not saved."
    finally:  # delete even when a step above failed
        deleted = hr_api.delete(f"{record}/delete/")
        assert deleted.status_code in (200, 204), (
            f"DELETE FAILED, remove by hand: {path} id {created['id']} named {name!r}: "
            f"HTTP {deleted.status_code} {deleted.text[:300]}")
    assert _read(hr_api, path, created["id"], test_company_id, name) is None, f"{path} id {created['id']} can still be read after delete."

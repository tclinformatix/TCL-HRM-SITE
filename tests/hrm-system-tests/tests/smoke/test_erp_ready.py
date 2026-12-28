"""
Is the ERP set up for what HR does? HRM cannot approve a request or pay a payroll run without it.
Read-only: it only reads the ERP, for the signed-in HR account's company (or FLOW_COMPANY_ID).

    python -m pytest -m "erp_ready and readonly"

A failure here is missing setup on that system, not a fault in the code: the message says what to add.
"""

from __future__ import annotations

import os

import pytest

from core.api_client import BackendApiClient
from core.people import ok
from core.test_meta import flow_case
from tests.api.helpers import company_id_of

pytestmark = [pytest.mark.erp_ready, pytest.mark.readonly]

SM = "/api/system-manager"
# every request type HRM sends to the ERP for approval (the TASK_TYPE of each handler in TCL-HRM-API)
TASK_TYPES = (
    "attendance_regularization_request", "employee_investment", "employee_loan", "employee_resignation",
    "employee_termination", "employee_working_location_transfer", "leave_encashment",
    "payroll_payment_collection", "payroll_run", "salary_advance", "salary_appraisal", "salary_increment_request",
)


def _case(n: int, title: str, expected: str):
    return flow_case(tc_id=f"ERP-{n:03d}", title=title, layer="B", module="Smoke", submodule="ERP setup",
                     severity="Critical", description=title, expected=expected)


@pytest.fixture(scope="module")
def erp(flow_config, hr_api) -> BackendApiClient:
    if not flow_config.erp_url:
        pytest.skip("Set FLOW_ERP_URL to check the ERP setup.")
    client = BackendApiClient(flow_config.erp_url, timeout=flow_config.timeout_ms // 1000)
    client.access_token = hr_api.access_token  # the ERP accepts the HRM sign-in
    return client


@pytest.fixture(scope="module")
def company(erp, hr_api) -> int:
    """The HR company's id in the ERP."""
    hrm_id = os.getenv("FLOW_COMPANY_ID") or company_id_of(hr_api)
    companies = ok(erp.get(f"{SM}/signatory-utils/engine/", params={"static": "true"}), "ERP companies")["companies"]
    found = next((c["id"] for c in companies if c["reference_id"] == str(hrm_id)), None)
    assert found, f"HRM company {hrm_id} is not in the ERP: the HRM to ERP sync has not delivered it."
    return found


@pytest.fixture(scope="module")
def engines(erp, company) -> list:
    return ok(erp.get(f"{SM}/signatory-engine/fetch-erp-signatory-engine/",
                      params={"company_id": company, "page_size": 100}), "ERP approval setups")["results"]


@_case(1, "The HR company has reached the ERP", "The ERP lists the company HR works for.")
def test_company_is_in_erp(company):
    assert company


@_case(2, "Each request type has approvers", "An approval setup with at least one layer, each with a signatory.")
@pytest.mark.parametrize("task_type", TASK_TYPES)
def test_approval_is_set_up(erp, engines, task_type):
    label = task_type.replace("_", " ").title()
    found = [e for e in engines if e["task_type"] == label]
    others = sorted({str(e["task_type"]) for e in engines}) or "none at all"
    assert found, (f"No approval setup for {label!r} in the ERP: HR's request of this type cannot be submitted. "
                   f"Setups this company has: {others}")
    for engine in found:
        where = engine.get("location_name") or "all locations"
        layers = ok(erp.get(f"{SM}/signatory-layer/fetch-erp-signatory-layers/",
                            params={"engine_pk": engine["id"], "page_size": 100}), "Approval layers")["results"]
        assert layers, f"{label!r} ({where}) has a setup with no approval layer."
        empty = [layer["layer_number"] for layer in layers if not layer["signatories"]]
        assert not empty, f"{label!r} ({where}): layer(s) {empty} have no signatory."


@_case(3, "Payroll accounting is ready", "Payroll can be posted and paid.")
def test_payroll_accounting_is_ready(erp, company):
    status = ok(erp.get("/api/accounting/payroll-accounting-config/config-status/",
                        params={"company_id": company, "company_uuid": company}), "Payroll accounting status")
    assert status["configured"] and status["disbursement_ready"], (
        f"{status.get('detail')} Missing accounts: {status.get('missing')}. "
        f"Employees without a cost center: {status.get('unassigned_employee_count')}. "
        f"Cannot pay because: {status.get('disbursement_blockers')}")

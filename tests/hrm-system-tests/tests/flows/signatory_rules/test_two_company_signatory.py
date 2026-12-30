"""
One person, two companies. A CEO's own (first) company is the test company; they are given access to a
second company through the same account, and should be able to sign that company's requests.

No company is created: the second one is an earlier test company (FLOW_SECOND_COMPANY names another).
"""

from __future__ import annotations

import os
from datetime import date, timedelta

import pytest

from core.api_client import BackendApiClient
from core.approvals import LAYERS, UTILS, ApprovalRoutes, decide, steps_of
from core.people import PERMISSIONS, People, TestOrg, ok
from core.test_meta import flow_case
from core.waits import poll

from ..self_service.flow import EMP
from ..self_service.test_01_location_transfer import BRANCH

TASK = "employee_working_location_transfer"
MINE = f"{EMP}/employee-working-location-transfer-requests"
MANAGED = f"{EMP}/employee-working-location-transfer-management"

pytestmark = pytest.mark.signatory_rules


def _case(n: int, title: str):
    return flow_case(
        tc_id=f"SIG-2C-{n:03d}", title=title, layer="B", module="Approvals", submodule="Two companies, one account",
        severity="Critical", description=title, expected=title, api_endpoint="/api/system-manager/signatory-layer/",
        preconditions=("A second test company exists and the admin account can manage it.",),
        steps=("The admin gives a CEO of the first company access to the second and makes them its signatory.",),
    )


class _AnyCompany(ApprovalRoutes):
    """Puts a signatory on a layer without first finding them in that company's picker."""

    def _wait_until_synced(self, employee_id: str) -> None:
        pass


@pytest.fixture(scope="module")
def second_company(admin_api, org) -> dict:
    found = ok(admin_api.get("/api/business_company/company/fetch-all/",
                             params={"page_size": 100, "search": "SQAFlow"}), "Test companies")["results"]
    wanted = os.getenv("FLOW_SECOND_COMPANY")
    others = [c for c in found if c["id"] != org.company["id"] and c.get("status") == "ACTIVE"
              and (not wanted or c["name"] == wanted)]
    if not others:
        pytest.skip("There is no second test company. Set FLOW_SECOND_COMPANY to one.")
    return max(others, key=lambda c: c["id"])


@pytest.fixture(scope="module")
def ceo(people):
    person = people.hire("md", employee_last_name="Director")
    people.grant(person.employee_id, ["employee-working-location-transfer-management"], ("view", "approve", "reject"))
    return person


@pytest.fixture(scope="module")
def company_b(admin_api, ceo, second_company) -> TestOrg:
    """Opening it gives the CEO access to the second company."""
    return TestOrg(admin_api, ceo.employee_id, name=second_company["name"], prefix=second_company["short_name"])


@pytest.fixture(scope="module")
def erp(admin_api, flow_config) -> BackendApiClient:
    if not flow_config.erp_url:
        pytest.skip("Set FLOW_ERP_URL.")
    client = BackendApiClient(flow_config.erp_url, timeout=flow_config.timeout_ms // 1000)
    client.access_token = admin_api.access_token

    def renew():
        admin_api.renew()
        return admin_api.access_token
    client.renew = renew
    return client


@pytest.fixture(scope="module")
def routes(erp, org, company_b, ceo) -> _AnyCompany:
    ApprovalRoutes(erp, org.company["id"])._wait_until_synced(ceo.employee_id)  # the CEO has reached the ERP
    return _AnyCompany(erp, company_b.company["id"])


def _picker(erp, routes: ApprovalRoutes, employee_id: str) -> list:
    found = ok(erp.get(f"{UTILS}/signatory-layer/", params={
        "employee": "true", "company_id": routes.company, "search": employee_id}), "Signatory picker")
    return [e["employee_id"] for e in found["employees"]["results"]]


@_case(1, "The CEO's one account reaches both companies")
def test_one_account_reaches_both_companies(admin_api, ceo, org, company_b):
    scope = ok(admin_api.get(f"{PERMISSIONS}/user-extended-permission/by-user/{ceo.employee_id}/"), "Company access")
    companies = {c for row in scope for c in row["companies"]}
    assert company_b.company["id"] in companies, f"No access to the second company: {companies}"
    listed = ceo.api.get("/api/business_company/company/fetch-all/", params={"page_size": 100})
    if listed.status_code == 200:  # refused when the CEO's role has no company screen
        seen = {c["id"] for c in listed.json()["results"]}
        assert {org.company["id"], company_b.company["id"]} <= seen, f"The CEO sees only {seen}"


@_case(2, "The second company's signatory list offers the CEO")
def test_second_company_picker_offers_the_ceo(erp, routes, ceo):
    assert ceo.employee_id in _picker(erp, routes, ceo.employee_id), (
        f"{ceo.employee_id} has access to the second company but cannot be chosen as its signatory: "
        "the list holds only people whose first company it is.")


@_case(3, "The CEO can be saved as a signatory of the second company")
def test_ceo_is_saved_as_signatory(erp, routes, ceo):
    if not routes.knows(TASK):
        pytest.skip("The ERP has not seen a location transfer yet. Run the self-service flow first.")
    engine = routes.route(TASK, ceo)
    layers = ok(erp.get(f"{LAYERS}/fetch-erp-signatory-layers/", params={"engine_pk": engine["id"], "page_size": 100}),
                "Layers")["results"]
    assert ceo.employee_id in str(layers), f"The layer was saved without the CEO: {layers}"


@_case(4, "The CEO approves a request of the second company with the same account")
def test_ceo_approves_the_second_company_request(admin_api, routes, ceo, company_b, flow_config):
    if not routes.knows(TASK):
        pytest.skip("The ERP has not seen a location transfer yet. Run the self-service flow first.")
    staff_b = People(admin_api, company_b)
    try:
        staff = staff_b.hire("employee")
        staff_b.grant(staff.employee_id, ["employee-working-location-transfer-request"], ("view", "create", "submit"))
        destination = company_b._child("company_location", company_b.branch_name, BRANCH)
        routes.route(TASK, ceo)
        draft = ok(staff.api.post(f"{MINE}/create/", json_body={
            "transferred_location": destination["id"], "reason": "SQA two-company signatory",
            "transfer_date": (date.today() + timedelta(days=30)).isoformat()}), "Draft a transfer")
        ok(staff.api.post(f"{MINE}/{draft['id']}/submit/"), "Submit the transfer")
        url = f"{MANAGED}/{draft['id']}/details/"
        offered: list = []

        def ready() -> bool:
            answer = ceo.api.get(url)
            offered[:] = steps_of(answer.json()) if answer.status_code == 200 else []
            return bool(offered)

        poll(ready, timeout=90, what="the CEO to be offered the second company's request")
        ok(decide(ceo, offered[0], "approve"), "Approve as the CEO")
        poll(lambda: ok(ceo.api.get(url), "Read")["status"].lower() == "approved", timeout=90, what="approval")
    finally:
        staff_b.cleanup(keep_data=flow_config.keep_data)

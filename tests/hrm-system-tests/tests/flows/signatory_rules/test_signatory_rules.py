"""
Approval rules of the ERP signatory chain, checked on working location transfers (every ERP-routed
request type shares them). Decisions are made through the API; one check looks at the screen.

Override permission = the engine's "allow override" switch plus a layer marked "can override"
(the last layer here). The decision time limit is one minute, so "expired" costs one minute.
"""

from __future__ import annotations

import time
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.approvals import decide, steps_of
from core.people import ok
from core.test_meta import flow_case
from core.waits import poll, wait_for_idle_ui

from ..self_service import sign
from ..self_service.flow import EMP

TASK = "employee_working_location_transfer"
MINE = f"{EMP}/employee-working-location-transfer-requests"
MANAGED = f"{EMP}/employee-working-location-transfer-management"
HR_PAGE = "employees/employee-working-location-transfer-management"
LIMIT = "00:01:00"

pytestmark = pytest.mark.signatory_rules


def _case(n: int, title: str, expected: str):
    return flow_case(
        tc_id=f"SIG-B-{n:03d}", title=title, layer="B", module="Approvals", submodule="Signatory rules",
        severity="Critical", description=title, expected=expected, api_endpoint="/api/signatory/",
        preconditions=("The ERP has an approval engine for location transfers of the test company.",),
        steps=("An employee submits a transfer.", "The signatories act on it as the title says."),
    )


@pytest.fixture(scope="module")
def destination(org):
    from ..self_service.test_01_location_transfer import BRANCH
    return org._child("company_location", org.branch_name, BRANCH)


@pytest.fixture(scope="module")
def submit(people, approvals, destination):
    """Routes transfers with the given rules, has a new employee submit one, returns its id."""
    def _submit(*approvers, override: bool = False, time_limit=None) -> int:
        staff = people.hire("employee")
        people.grant(staff.employee_id, ["employee-working-location-transfer-request"], ("view", "create", "submit"))
        approvals.route(TASK, *approvers, override=override, time_limit=time_limit)
        draft = ok(staff.api.post(f"{MINE}/create/", json_body={
            "transferred_location": destination["id"], "reason": "SQA signatory rules",
            "transfer_date": (date.today() + timedelta(days=30)).isoformat()}), "Draft a transfer")
        ok(staff.api.post(f"{MINE}/{draft['id']}/submit/"), "Submit the transfer")
        return draft["id"]
    return _submit


def _details(person, pk):
    """The transfer, once the ERP has answered with its approval layers."""
    found: dict = {}

    def loaded() -> bool:
        found.update(ok(person.api.get(f"{MANAGED}/{pk}/details/"), "Transfer details"))
        return bool(steps_of(found))
    poll(loaded, timeout=60, what="the ERP to return the approval layers")
    return found


def _status(person, pk) -> str:
    return _details(person, pk)["status"]


def _becomes(person, pk, status):
    sign.wait_for(lambda: _details(person, pk), "status", status)


def _override(person, pk, direction: str):
    chain = _details(person, pk)["signatory_details"]
    return person.api.post(f"/api/signatory/override-{direction}/", json_body={
        "task_type": chain["task_type"], "task_content_type_id": chain["task_content_type_id"], "task_object_id": chain["task_object_id"],
        "comments": "SQA signatory rules"})


def _refused(resp, what: str):
    assert resp.status_code in (400, 403), f"{what} was not refused: HTTP {resp.status_code} {resp.text[:300]}"


# -- normal order ------------------------------------------------------------

@_case(1, "Layer 2 cannot decide before layer 1", "Both refused; the request stays Pending.")
def test_layer2_waits_its_turn(submit, layer1, layer2):
    pk = submit(layer1, layer2)
    first, second = steps_of(_details(layer2, pk))
    assert not second["can_approve"] and not second["can_reject"], f"Layer 2 is offered a decision early: {second}"
    _refused(decide(layer2, second, "approve"), "Layer 2 approving first")
    _refused(decide(layer2, second, "reject"), "Layer 2 rejecting first")
    assert _status(layer1, pk) == "Pending"


@_case(2, "Layer 2 rejects after layer 1 approved", "The request is Rejected.")
def test_layer2_rejects(submit, layer1, layer2):
    pk = submit(layer1, layer2)
    first, second = steps_of(_details(layer1, pk))
    ok(decide(layer1, first, "approve"), "Layer 1 approves")
    ok(decide(layer2, second, "reject"), "Layer 2 rejects")
    _becomes(layer1, pk, "Rejected")


# -- override permission -----------------------------------------------------

@_case(3, "Without override permission, layer 2 cannot approve or reject layer 1's step", "Both refused.")
def test_no_override_without_permission(submit, layer1, layer2):
    pk = submit(layer1, layer2, override=False)
    first, _ = steps_of(_details(layer2, pk))
    _refused(decide(layer2, first, "approve"), "Approving a lower layer without permission")
    _refused(decide(layer2, first, "reject"), "Rejecting a lower layer without permission")
    assert _status(layer1, pk) == "Pending"


@_case(4, "With override permission, layer 2 approves layer 1's step",
       "Layer 2's own step follows automatically, so the request is Approved.")
def test_override_permission_approves_lower_layer(submit, layer1, layer2):
    pk = submit(layer1, layer2, override=True)
    first, _ = steps_of(_details(layer2, pk))
    ok(decide(layer2, first, "approve"), "Layer 2 approves layer 1's step")
    _becomes(layer1, pk, "Approved")
    assert [s["status"] for s in steps_of(_details(layer1, pk))] == ["Approved", "Approved"]


@_case(5, "With override permission, layer 2 rejects layer 1's step", "The request is Rejected.")
def test_override_permission_rejects_lower_layer(submit, layer1, layer2):
    pk = submit(layer1, layer2, override=True)
    first, _ = steps_of(_details(layer2, pk))
    ok(decide(layer2, first, "reject"), "Layer 2 rejects layer 1's step")
    _becomes(layer1, pk, "Rejected")


@_case(6, "Override permission never reaches upwards", "Layer 1 cannot act on layer 2's step.")
def test_override_never_reaches_up(submit, layer1, layer2):
    pk = submit(layer1, layer2, override=True)
    _, second = steps_of(_details(layer1, pk))
    _refused(decide(layer1, second, "approve"), "Layer 1 approving layer 2's step")
    assert _status(layer1, pk) == "Pending"


# -- final-layer override ----------------------------------------------------

@_case(7, "The final layer override-approves while layer 1 is still pending", "Approved; layer 1 has nothing left.")
def test_final_override_approve(submit, layer1, layer2):
    pk = submit(layer1, layer2)
    ok(_override(layer2, pk, "approve"), "Override approve")
    _becomes(layer1, pk, "Approved")
    first, _ = steps_of(_details(layer1, pk))
    assert not first["can_approve"] and not first["can_reject"], f"Layer 1 can still decide: {first}"


@_case(8, "The final layer override-rejects while layer 1 is still pending", "Rejected.")
def test_final_override_reject(submit, layer1, layer2):
    pk = submit(layer1, layer2)
    ok(_override(layer2, pk, "reject"), "Override reject")
    _becomes(layer1, pk, "Rejected")


@_case(9, "A layer that is not final cannot override", "Both refused; the request stays Pending.")
def test_only_final_layer_overrides(submit, layer1, layer2):
    pk = submit(layer1, layer2, override=True)
    _refused(_override(layer1, pk, "approve"), "Override approve by layer 1")
    _refused(_override(layer1, pk, "reject"), "Override reject by layer 1")
    assert _status(layer2, pk) == "Pending"


# -- changing a decision -----------------------------------------------------

@_case(10, "Without a time limit a decision cannot be changed", "Refused; the approval stands.")
def test_no_change_without_time_limit(submit, layer1, layer2):
    pk = submit(layer1, layer2)
    first, _ = steps_of(_details(layer1, pk))
    ok(decide(layer1, first, "approve"), "Approve")
    _refused(decide(layer1, first, "reject"), "Changing an approval with no time limit set")
    assert _status(layer2, pk) == "Pending"


@_case(11, "Within the time limit a signatory changes approve to reject", "The request is Rejected.")
def test_change_within_time_limit(submit, layer1, layer2):
    pk = submit(layer1, layer2, time_limit=LIMIT)
    first, _ = steps_of(_details(layer1, pk))
    ok(decide(layer1, first, "approve"), "Approve")
    ok(decide(layer1, first, "reject"), "Change to reject within the limit")
    _becomes(layer2, pk, "Rejected")


@_case(12, "Once the next layer has acted, the earlier decision cannot be changed", "Refused although in time.")
def test_no_change_after_next_layer_acted(submit, layer1, layer2, layer3):
    pk = submit(layer1, layer2, layer3, time_limit="00:10:00")
    first, second, _ = steps_of(_details(layer1, pk))
    ok(decide(layer1, first, "approve"), "Layer 1 approves")
    ok(decide(layer2, second, "approve"), "Layer 2 approves")
    _refused(decide(layer1, first, "reject"), "Changing after the next layer acted")
    assert _status(layer1, pk) == "Pending"


@pytest.fixture(scope="module")
def expired(submit, layer1, layer2):
    """One request decided by layer 1 and one fully approved, both left until the minute has passed."""
    waiting = submit(layer1, layer2, time_limit=LIMIT)
    first, _ = steps_of(_details(layer1, waiting))
    ok(decide(layer1, first, "approve"), "Approve")

    approved = submit(layer1, layer2, time_limit=LIMIT)
    a, b = steps_of(_details(layer1, approved))
    ok(decide(layer1, a, "approve"), "Layer 1 approves")
    ok(decide(layer2, b, "approve"), "Layer 2 approves")
    _becomes(layer1, approved, "Approved")
    time.sleep(65)
    return {"waiting": waiting, "approved": approved, "step": first}


@_case(13, "After the time limit the decision cannot be changed, and no button offers it", "Refused; no buttons.")
def test_no_change_after_time_limit(expired, approvals, screens, layer1, layer2, org):
    approvals.route(TASK, layer1, layer2, time_limit=LIMIT)
    pk = expired["waiting"]
    first, _ = steps_of(_details(layer1, pk))
    assert not first["can_approve"] and not first["can_reject"], f"A change is still offered: {first}"
    _refused(decide(layer1, expired["step"], "reject"), "Changing after the time limit")
    assert _status(layer2, pk) == "Pending"

    desk = screens.signed_in(layer1, "layer1")
    desk.app.open(f"/{HR_PAGE}/{pk}?company={desk.company_id}&company_id={desk.company_id}")
    wait_for_idle_ui(desk.page)
    scope = sign.card(desk)
    expect(scope.get_by_text("Layer 2").first).to_be_visible()
    assert sign.offered(desk) == [], f"The screen still offers {sign.offered(desk)}"


@_case(14, "After the time limit even the final layer cannot override-reject an approval", "Refused; Approved.")
def test_no_final_override_after_time_limit(expired, approvals, layer1, layer2):
    approvals.route(TASK, layer1, layer2, time_limit=LIMIT)
    pk = expired["approved"]
    _refused(_override(layer2, pk, "reject"), "Override reject after the time limit")
    assert _status(layer1, pk) == "Approved"


@_case(15, "Within the time limit the final layer override-rejects its own approval", "Rejected.")
def test_final_override_reject_within_time_limit(submit, layer1, layer2):
    pk = submit(layer1, layer2, time_limit=LIMIT)
    ok(_override(layer2, pk, "approve"), "Override approve")
    _becomes(layer1, pk, "Approved")
    ok(_override(layer2, pk, "reject"), "Override reject within the limit")
    _becomes(layer1, pk, "Rejected")

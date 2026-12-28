"""
A request travels from the employee through the ERP to the approver and back.

Investment declarations are used because an employee can file one without any salary
or attendance set up. The modules' own rules are tested in their suites.
"""

from __future__ import annotations

import secrets

import pytest

from core.approvals import decide, steps_of
from core.people import ok
from core.test_meta import flow_case
from core.waits import poll

MINE = "/api/employee/employee/employee-investment-requests"
MANAGED = "/api/employee/employee/employee-investment-management"


def _case(tc_id: str, title: str, expected: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Roles", submodule="Approvals", severity="Critical",
        description=title, expected=expected, api_endpoint="POST /api/signatory/<id>/approve/",
        preconditions=("The ERP has an active approval engine for investments of the test company.",),
        steps=("The employee files and submits an investment.", "The people named below act on it."),
    )


@pytest.fixture
def submitted(employee, approvals):
    """Submits a new declaration to the given approvers and returns its id."""
    def _submit(*approvers):
        draft = ok(employee.api.post(f"{MINE}/create/", json_body={
            "fiscal_year": "2026", "investment_type": "Bonds", "investment_amount": f"{secrets.randbelow(90000) + 1000}.00",
            "investment_date": "2026-12-01"}), "File the investment")
        assert draft["declaration_status"] == "Draft"
        sent = ok(approvals.submit("employee_investment", lambda: employee.api.post(
            f"{MINE}/{draft['id']}/submit/"), *approvers), "Submit the investment")
        assert sent["declaration_status"] == "Pending"
        return draft["id"]
    return _submit


def _details(person, pk):
    base = MINE if person.role == "employee" else MANAGED
    return ok(person.api.get(f"{base}/{pk}/details/"), f"Details as {person.role}")


def _wait_for_status(employee, pk, status):
    """The ERP reports the decision back to HRM."""
    poll(lambda: _details(employee, pk)["declaration_status"] == status, timeout=60, what=f"the request to be {status}")


@pytest.mark.smoke
@_case("APPR-B-001", "The MD's approval reaches the employee's request, once", "Pending, then Approved; a second approval is refused.")
def test_md_approves(submitted, employee, md):
    pk = submitted(md)
    [step] = steps_of(_details(md, pk))
    assert step["can_approve"] and step["can_reject"], f"The MD cannot act on the request: {step}"

    ok(decide(md, step, "approve"), "Approve")
    _wait_for_status(employee, pk, "Approved")
    [step] = steps_of(_details(employee, pk))
    assert step["status"] == "Approved"
    again = decide(md, step, "approve")
    assert again.status_code == 400, f"Approved twice: HTTP {again.status_code} {again.text[:300]}"


@_case("APPR-B-002", "The MD's rejection reaches the employee's request", "Pending, then Rejected.")
def test_md_rejects(submitted, employee, md):
    pk = submitted(md)
    [step] = steps_of(_details(md, pk))
    ok(decide(md, step, "reject"), "Reject")
    _wait_for_status(employee, pk, "Rejected")


@pytest.mark.security
@_case("APPR-B-003", "Nobody but the named approver can decide", "400 for the employee and a read-only user; the request stays Pending.")
@pytest.mark.parametrize("action", ["approve", "reject"])
def test_others_cannot_decide(action, submitted, employee, readonly, md):
    pk = submitted(md)
    [step] = steps_of(_details(employee, pk))
    for person in (employee, readonly):
        resp = decide(person, step, action)
        assert resp.status_code == 400 and "Not Authorized" in resp.text, \
            f"{person.role} could {action}: HTTP {resp.status_code} {resp.text[:300]}"
    assert _details(employee, pk)["declaration_status"] == "Pending"


@_case("APPR-B-004", "The MD can act only after the first approver", "The MD is refused, the request stays Pending until both approved.")
def test_approvers_act_in_order(submitted, employee, readonly, md):
    pk = submitted(readonly, md)
    first, second = steps_of(_details(md, pk))
    early = decide(md, second, "approve")
    assert early.status_code == 400, f"The MD skipped the first approver: HTTP {early.status_code} {early.text[:300]}"

    ok(decide(readonly, first, "approve"), "First approval")
    assert _details(employee, pk)["declaration_status"] == "Pending"
    ok(decide(md, second, "approve"), "Final approval")
    _wait_for_status(employee, pk, "Approved")

"""Flow 7, My Leave Requests. Leave has its own approval chain inside HRM (not the ERP): layers on the
leave policy. Layer 1 rejects one request, both layers approve another, and the final layer override
approves and override rejects without waiting for layer 1."""

from __future__ import annotations

import re
from datetime import date, timedelta

import pytest
from playwright.sync_api import expect

from core.people import ok
from core.waits import wait_for_idle_ui

from ..hr_setup.desk import exact
from . import sign
from .conftest import step
from .flow import rows

LEAVE = "/api/service_leave_management"
MINE = f"{LEAVE}/employee-leave-request"
MANAGED = f"{LEAVE}/leave-management"
MY_PAGE = "leave-management/my-leave-requests"
HR_PAGE = "leave-management/employee-leave-management"
POLICY = "SQA Self Service Leave"
ACTIONS = ("Approve", "Reject", "Override Approve", "Override Reject")


def _case(n: int, title: str, route: str = MY_PAGE, endpoint: str = ""):
    return step(f"ESS-LEV-{n:02d}", title, module="Leave", route=f"/{route}", endpoint=endpoint)


def _workday(n: int) -> date:
    """The n-th Monday-to-Wednesday at least two weeks ahead; each request needs days of its own."""
    day, found = date.today() + timedelta(days=14), 0
    while True:
        if day.weekday() < 3:
            if found == n:
                return day
            found += 1
        day += timedelta(days=1)


@pytest.fixture(scope="class")
def chain(org, hr_api, layer1, layer2):
    """The kept policy, with this run's signatories on its two layers."""
    company = org.company["id"]
    listed = rows(ok(hr_api.get(f"{LEAVE}/leave-policies/fetch/", params={"company_id": company, "page_size": 100}), "Policies"))
    policy = next((p for p in listed if p.get("leave_type") == POLICY), None)
    if policy is None:
        policy = ok(hr_api.post(f"{LEAVE}/leave-policies/create/", json_body={
            "company": company, "leave_type": POLICY, "leave_days_per_year": 30, "is_paid": True, "is_active": True,
            "is_department_lead_first_signatory": False, "is_line_manager_first_signatory": False,
            "max_carry_forward_percentage": 0}), "Create the leave policy")
        policy = policy.get("data", policy)
    layers = sorted(rows(ok(hr_api.get(f"{LEAVE}/leave-signatory-layers/fetch/", params={
        "company_id": company, "location_id": org.location["id"], "policy_id": policy["id"], "page_size": 100}),
        "Layers")), key=lambda x: x["signatory_layer"])
    for number, person in enumerate((layer1, layer2)):
        signatory = [person.record.get("id") or person.employee_id]
        if number < len(layers):
            ok(hr_api.patch(f"{LEAVE}/leave-signatory-layers/{layers[number]['id']}/update/",
                               json_body={"signatories": signatory}), "Update a leave layer")
        else:
            ok(hr_api.post(f"{LEAVE}/leave-signatory-layers/create/", json_body={
                "company_leave_policy": policy["id"], "signatory_location": org.location["id"], "signatories": signatory}), "Create a leave layer")
    return policy


@pytest.fixture(scope="class")
def staff(people):
    person = people.self_service()
    people.grant(person.employee_id, ["my-leave-requests"], ("view", "create", "update"))
    return person


def _status(person, base, pk) -> str:
    body = sign.details(person, f"{base}/{pk}/detail/")
    return str(body.get("data", body)["status"])


def _becomes(person, base, pk, status):
    sign.wait_for(lambda: {"status": _status(person, base, pk)}, "status", status)


def _apply(screens, staff, nth: int) -> int:
    desk = screens.open_desks["employee"]
    for later in range(0, 60, 3):  # an earlier run's request may already hold the day
        desk.open(MY_PAGE, "My Leave Requests")
        form = desk.form("Create Leave Request")
        desk.choose(form, "Leave Policy", POLICY)
        desk.pick_date(form, "Start Date", _workday(nth + later))
        desk.pick_date(form, "End Date", _workday(nth + later))
        form.get_by_placeholder("State The Reason").fill(f"SQA flow: leave request {nth + 1}")
        try:
            created = sign.save_confirmed(desk, form, "Submit Application", f"{MINE}/create/")
            break
        except AssertionError as error:
            if "overlaps with an existing" not in str(error):
                raise
            desk.page.reload()
    else:
        pytest.fail("No free day for a leave request.")
    pk = created.get("data", created)["id"]
    _becomes(staff, MINE, pk, "Pending")
    return pk


def _flow_card(screens, person, who: str, pk: int):
    """The request's "Signatory Approvals Flow", every layer unfolded."""
    desk = screens.signed_in(person, who)
    desk.app.open(f"/{HR_PAGE}/{pk}?company={desk.company_id}&company_id={desk.company_id}")
    wait_for_idle_ui(desk.page)
    desk.button(re.compile(r"^\s*Signatory Approvals\s*$")).click()
    modal = desk.page.locator(".modal.show").last
    # layers arrive unfolded
    expect(modal.get_by_text(re.compile(r"Signatory Layer \d")).first).to_be_visible()
    return desk, modal


def _offered(modal):
    return [name for name in ACTIONS if modal.get_by_role("button", name=exact(name)).count()]


def _decide(desk, modal, action: str, comment: str) -> None:
    modal.get_by_role("button", name=exact(action)).first.click()
    confirm = desk.page.locator(".modal.show").filter(has_text="Are you sure").last
    confirm.locator("textarea").fill(comment)
    with desk.page.expect_response(lambda r: f"{MANAGED}/" in r.url and r.request.method == "POST",
                                   timeout=45000) as answer:
        confirm.get_by_role("button", name=re.compile(rf"^\s*{action} Leave Request\s*$")).click()
    resp = answer.value
    assert resp.ok, f"{action}: HTTP {resp.status} {resp.text()[:400]}"
    wait_for_idle_ui(desk.page)


@pytest.mark.self_service
class TestLeave:
    @_case(1, "The employee signs in on the sign-in screen", "auth/sign-in")
    def test_01_employee_signs_in(self, screens, staff, chain):
        desk = screens.signed_out(staff)
        desk.app.open_sign_in()
        desk.app.submit_sign_in(staff.employee_id, staff.password)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, "The employee applies for a day of leave; it is pending", endpoint=f"POST {MINE}/create/")
    def test_02_apply(self, screens, staff):
        type(self).first = _apply(screens, staff, 0)

    @_case(3, "Layer 1 rejects it with a comment", HR_PAGE, f"POST {MANAGED}/<id>/reject/")
    def test_03_layer1_rejects(self, screens, layer1):
        desk, modal = _flow_card(screens, layer1, "layer1", self.first)
        assert {"Approve", "Reject"} <= set(_offered(modal)), f"Layer 1 is offered {_offered(modal)}"
        _decide(desk, modal, "Reject", "SQA flow: not this time")
        _becomes(layer1, MANAGED, self.first, "Rejected")

    @_case(4, "The employee sees the leave rejected")
    def test_04_employee_sees_rejection(self, screens, staff):
        assert _status(staff, MINE, self.first).lower() == "rejected"
        desk = screens.open_desks["employee"]
        desk.open(MY_PAGE, "My Leave Requests")
        expect(desk.page.get_by_text(re.compile(r"^\s*Rejected\s*$", re.I)).locator("visible=true").first).to_be_visible()

    @_case(5, "A second request: layer 1 approves and it waits for layer 2", HR_PAGE, f"POST {MANAGED}/<id>/approve/")
    def test_05_layer1_approves(self, screens, staff, layer1):
        type(self).second = _apply(screens, staff, 1)
        desk, modal = _flow_card(screens, layer1, "layer1", self.second)
        _decide(desk, modal, "Approve", "SQA flow: fine by me")
        assert _status(layer1, MANAGED, self.second).lower() == "pending", "One layer of two must not finish it."

    @_case(6, "Layer 2 approves; the leave is approved", HR_PAGE, f"POST {MANAGED}/<id>/approve/")
    def test_06_layer2_approves(self, screens, staff, layer2):
        desk, modal = _flow_card(screens, layer2, "layer2", self.second)
        _decide(desk, modal, "Approve", "SQA flow: approved")
        _becomes(staff, MINE, self.second, "Approved")

    @_case(7, "The final layer override-approves while layer 1 is still pending", HR_PAGE,
           f"POST {MANAGED}/<id>/override-approve/")
    def test_07_final_override_approve(self, screens, staff, layer2):
        pk = _apply(screens, staff, 2)
        desk, modal = _flow_card(screens, layer2, "layer2", pk)
        assert "Override Approve" in _offered(modal), f"The final layer is offered {_offered(modal)}"
        _decide(desk, modal, "Override Approve", "SQA flow: override")
        _becomes(staff, MINE, pk, "Approved")

    @_case(8, "The final layer override-rejects while layer 1 is still pending", HR_PAGE,
           f"POST {MANAGED}/<id>/override-reject/")
    def test_08_final_override_reject(self, screens, staff, layer1, layer2):
        pk = _apply(screens, staff, 3)
        _, modal = _flow_card(screens, layer1, "layer1", pk)
        assert not {"Override Approve", "Override Reject"} & set(_offered(modal)), "A lower layer is offered an override."
        desk, modal = _flow_card(screens, layer2, "layer2", pk)
        _decide(desk, modal, "Override Reject", "SQA flow: override")
        _becomes(staff, MINE, pk, "Rejected")

    @_case(99, "The employee signs out", "auth/sign-in")
    def test_99_employee_signs_out(self, screens):
        if "employee" not in screens.open_desks:
            pytest.skip("The employee never signed in.")
        screens.open_desks["employee"].sign_out()

"""Flow 3, Offboarding policies: HR sets the resignation and termination notice periods."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from .conftest import step
from .desk import find

SETTINGS = "/api/employee/employee"
RESIGNATION = {"name": "SQA Resignation Notice", "days": "30"}
TERMINATION = {"name": "SQA Termination Notice", "days": "15"}


def _case(n: int, title: str, route: str = "", endpoint: str = ""):
    return step(f"HRS-OFF-{n:02d}", title, module="Offboarding", route=route, endpoint=endpoint)


def set_notice_policy(desk, kind: str, heading: str, policy: dict) -> None:
    """Create the named notice policy, or open the kept one, check what it shows and save it again."""
    resource = f"company-{kind}-policy-settings"
    url = f"{SETTINGS}/{resource}/fetch/"

    def stored():
        return find(desk.api, url, lambda r: policy["name"] in str(r.values()), company_id=desk.company_id)

    desk.open(f"offboarding/{kind}-policy", heading)
    if stored() is None:
        form = desk.form(f"Create {kind.title()} Policy")
        desk.fill(form, "Notice Period Name", policy["name"])
        desk.fill(form, "Notice Period (Days)", policy["days"])
        desk.fill(form, "Description (Optional)", "Set up by the SQA HR setup flow.")
        desk.save(form, "Create Policy", f"{resource}/create")
        desk.open(f"offboarding/{kind}-policy", heading)  # staging leaves the list after a create
    else:
        form = desk.edit(policy["name"])
        assert desk.value(form, "Notice Period Name") == policy["name"]
        assert desk.value(form, "Notice Period (Days)") == policy["days"], "The form does not show the saved days."
        desk.save(form, re.compile(r"^\s*(Update|Save)"), f"{resource}/")
        desk.open(f"offboarding/{kind}-policy", heading)
    assert stored() is not None, f"{policy['name']} is not stored."
    expect(desk.row(policy["name"])).to_contain_text(policy["days"])


@pytest.mark.hr_setup
class TestOffboardingPolicies:
    @_case(1, "HR signs in on the sign-in screen", "/auth/sign-in")
    def test_01_hr_signs_in(self, desk, credentials):
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)

    @_case(2, f"Resignation policy: {RESIGNATION['days']} days notice", "/offboarding/resignation-policy",
           f"POST {SETTINGS}/company-resignation-policy-settings/create/")
    def test_02_resignation_policy(self, desk):
        set_notice_policy(desk, "resignation", "Resignation Policy", RESIGNATION)

    @_case(3, f"Termination policy: {TERMINATION['days']} days notice", "/offboarding/termination-policy",
           f"POST {SETTINGS}/company-termination-policy-settings/create/")
    def test_03_termination_policy(self, desk):
        set_notice_policy(desk, "termination", "Termination Policy", TERMINATION)

    @_case(99, "HR signs out", "/auth/sign-in")
    def test_99_hr_signs_out(self, desk):
        desk.sign_out()

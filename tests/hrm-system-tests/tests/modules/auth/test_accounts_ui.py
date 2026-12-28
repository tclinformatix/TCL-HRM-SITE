"""Password and access screens, as a new employee and an ordinary employee see them."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from adapters.base import HOME_PATH
from core.api_client import BackendApiClient
from core.parity import parity
from core.session import sign_in_context
from core.test_meta import flow_case
from core.waits import is_api_call, wait_for_idle_ui

CHANGE = "/api/auth/change-password/"
HR_PAGE = "/business-company/industry"


def _case(tc_id: str, title: str, layer: str, severity: str, expected: str, route: str = ""):
    return flow_case(
        tc_id=tc_id, title=title, layer=layer, module="Authentication", submodule="Accounts UI",
        severity=severity, description=title, expected=expected, route=route,
        preconditions=("HR can create employees in the test company.",),
        steps=("Follow the title in the browser.",),
    )


def _fill_new_password(page, current: str, new: str, confirm: str) -> None:
    page.locator("input[name='current_password']").fill(current)
    page.locator("input[name='new_password']").fill(new)
    page.locator("input[name='new_password_confirm']").fill(confirm)


@pytest.mark.smoke
@pytest.mark.security
@_case("AUTH-BF-030", "A new employee is sent to set a password, and can use the app only after it", "BF", "Critical",
       "Sign-in lands on the change-password screen; a valid new password opens the dashboard; the default password stops working.",
       "/auth/change-password")
def test_first_login_flow(app, people, flow_config):
    record = people.create("employee")
    employee_id, default = record["employee_id"], people.default_password(record["employee_id"])
    new = "Sq!Fresh-7a-" + employee_id

    app.open_sign_in()
    app.submit_sign_in(employee_id, default)
    expect(app.page).to_have_url(re.compile(r".*change-password.*"), timeout=30000)
    wait_for_idle_ui(app.page)
    parity.observe("First sign-in", app.key, "screen", re.sub(r"\?.*", "", app.page.url.split("//", 1)[1].split("/", 1)[1]))

    update = app.page.get_by_role("button", name=re.compile("Update Password", re.I))
    sent = []
    app.page.on("request", lambda r: sent.append(r.url) if CHANGE in r.url else None)

    # The screen stops a weak or mismatched password before it reaches the server.
    for weak, confirm, message in (("weakpass", "weakpass", "uppercase"), (new, new + "x", "match")):
        _fill_new_password(app.page, default, weak, confirm)
        update.click()
        expect(app.page.get_by_text(re.compile(message, re.I)).first).to_be_visible()
    assert not sent, f"A password the screen rejected was still sent: {sent}"

    # The server refuses a wrong current password and the screen says so.
    _fill_new_password(app.page, "Wrong!12345", new, new)
    with app.page.expect_response(lambda r: CHANGE in r.url) as refused:
        update.click()
    assert refused.value.status == 400, f"HTTP {refused.value.status}"
    expect(app.page.get_by_text(re.compile("incorrect", re.I)).first).to_be_visible()
    expect(app.page).to_have_url(re.compile(r".*change-password.*"))

    _fill_new_password(app.page, default, new, new)
    with app.page.expect_response(lambda r: CHANGE in r.url) as accepted:
        update.click()
    assert accepted.value.status == 200, f"HTTP {accepted.value.status}"
    expect(app.page).not_to_have_url(re.compile(r".*change-password.*"), timeout=30000)
    wait_for_idle_ui(app.page)
    parity.observe("First sign-in", app.key, "landing path after the change", re.sub(r"\?.*", "", app.page.url.split(app.profile.url, 1)[-1]))

    assert BackendApiClient(flow_config.backend_url).login(employee_id, default).status_code == 401
    assert BackendApiClient(flow_config.backend_url).login(employee_id, new).status_code == 200


@_case("AUTH-BF-031", "The reset page gives the same answer for an existing and an unknown account", "BF", "High",
       "HTTP 200 and the same visible message both times.", "/auth/reset-password")
def test_reset_page_does_not_reveal_accounts(app, people, unknown_identifier):
    existing = people.create("employee")["employee_id"]
    seen = []
    for identifier in (existing, unknown_identifier):
        app.open("/auth/reset-password")
        app.page.locator("input[name='identifier']").fill(identifier)
        with app.page.expect_response(is_api_call("/api/auth/password-reset/request/", "POST")) as info:
            app.page.get_by_role("button", name=re.compile("Send Reset Code", re.I)).click()
        if info.value.status == 429:
            pytest.skip("The server allows 10 reset e-mails an hour from one address; this run used them up.")
        assert info.value.status == 200, f"HTTP {info.value.status}"
        wait_for_idle_ui(app.page)
        seen.append(re.sub(re.escape(identifier), "<id>", app.page.locator("body").inner_text()))
    assert seen[0] == seen[1], "The page reads differently for an existing account."
    parity.observe("Reset password", app.key, "page text", seen[0])


@pytest.mark.security
@_case("AUTH-BF-032", "An ordinary employee has no HR menu and is refused an HR page", "BF", "Critical",
       "No Business & Company menu entry; the HR page shows no list, only a permission message.", HR_PAGE)
def test_employee_sees_no_hr_screens(app, context, employee, flow_config):
    sign_in_context(context, flow_config.backend_url, app.profile.url, employee.employee_id, employee.password)
    app.open(HOME_PATH)
    wait_for_idle_ui(app.page)
    expect(app.page.get_by_text("Business & Company", exact=True)).to_have_count(0)

    answers = []
    app.page.on("response", lambda r: answers.append(r.status) if "/api/business_company/industry/fetch-all" in r.url else None)
    app.open(HR_PAGE)
    wait_for_idle_ui(app.page)
    expect(app.page.locator("table:visible")).to_have_count(0)
    expect(app.page.get_by_text(re.compile(r"permission|not available|access denied", re.I)).first).to_be_visible()
    assert all(code in (401, 403) for code in answers), f"The list data was requested and answered: {answers}"
    parity.observe("Employee on an HR page", app.key, "list requests answered", sorted(set(answers)))

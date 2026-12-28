"""Sign-in, session and route protection in the browser, on each targeted frontend."""

from __future__ import annotations

import re
from urllib.parse import parse_qs, urlsplit

import pytest
from playwright.sync_api import expect

from adapters.base import HOME_PATH, SIGN_IN_PATH
from core.parity import parity
from core.session import sign_in_context
from core.test_meta import flow_case
from core.waits import is_api_call, wait_for_idle_ui

PROTECTED_PATH = "/business-company/industry"
ON_SIGN_IN = re.compile(rf".*{SIGN_IN_PATH}.*")


def _case(tc_id: str, title: str, layer: str, severity: str, expected: str):
    return flow_case(
        tc_id=tc_id, title=title, layer=layer, module="Authentication", submodule="Sign-In UI",
        severity=severity, description=title, expected=expected, route=SIGN_IN_PATH,
        preconditions=("Frontend and HRM API are reachable.",),
        steps=(f"Follow the title on `{SIGN_IN_PATH}`.",),
    )


def _origin(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


@pytest.mark.smoke
@_case("AUTH-F-010", "Empty submit is blocked with validation messages", "F", "Critical",
       "Messages shown, no login request sent.")
def test_empty_submit_blocked(app, telemetry):
    app.open_sign_in()
    expect(app.identifier_input).to_have_attribute("placeholder", re.compile("employee id|email", re.I))
    expect(app.password_input).to_have_attribute("placeholder", re.compile("password", re.I))
    app.sign_in_button.click()
    expect(app.page.locator("form .invalid-feedback:visible").first).to_be_visible()

    sent = [r for r in telemetry.captured_responses if "/api/auth/login/" in r["url"]]
    assert not sent, "Empty form sent a login request."
    assert not telemetry.page_errors, telemetry.page_errors
    parity.observe("Sign-in: empty submit", app.key, "messages", app.form_messages())


@_case("AUTH-F-011", "Password can be shown and hidden", "F", "Low", "Input type toggles.")
def test_password_visibility_toggle(app):
    app.open_sign_in()
    app.password_input.fill("Secret!123")
    expect(app.password_input).to_have_attribute("type", "password")
    app.password_visibility_toggle.click()
    expect(app.password_input).to_have_attribute("type", "text")
    app.password_visibility_toggle.click()
    expect(app.password_input).to_have_attribute("type", "password")


@_case("AUTH-BF-012", "Wrong credentials show an error and stay on sign-in", "BF", "Critical",
       "HTTP 401, visible error, no token stored.")
def test_wrong_credentials_show_error(app, unknown_identifier):
    app.open_sign_in()
    with app.page.expect_response(is_api_call("/api/auth/login/", "POST")) as info:
        app.submit_sign_in(unknown_identifier, "Wrong!12345")
    assert info.value.status == 401, f"Expected 401, got {info.value.status}"

    expect(app.page.locator("form .invalid-feedback:visible, form .alert:visible").first).to_be_visible()
    expect(app.page).to_have_url(ON_SIGN_IN)
    assert not app.stored_access_token()
    parity.observe("Sign-in: wrong credentials", app.key, "messages", app.form_messages())


@pytest.mark.smoke
@_case("AUTH-BF-013", "Valid credentials sign in and open the dashboard", "BF", "Critical",
       "HTTP 200, token stored, lands on the dashboard without page errors.")
def test_valid_sign_in(app, telemetry, credentials):
    app.open_sign_in()
    with app.page.expect_response(is_api_call("/api/auth/login/", "POST")) as info:
        app.submit_sign_in(*credentials)
    response = info.value
    assert response.status == 200, f"Login returned HTTP {response.status}"
    sent_keys = sorted(response.request.post_data_json or {})

    app.page.wait_for_url(f"**{HOME_PATH}**", timeout=30000)
    assert app.stored_access_token(), "No access token stored after sign-in."
    wait_for_idle_ui(app.page)
    assert len(app.page.locator("body").inner_text().strip()) > 30, "The dashboard is blank."
    assert not telemetry.page_errors, telemetry.page_errors
    parity.observe("Sign-in: success", app.key, "login payload keys", sent_keys)
    parity.observe("Sign-in: success", app.key, "landing path", urlsplit(app.page.url).path)


@pytest.mark.security
@_case("AUTH-F-014", "Protected page without a session redirects to sign-in", "F", "Critical",
       "Sign-in opens with `redirectTo` set to the requested page.")
def test_protected_page_requires_session(app):
    app.page.goto(app.url(PROTECTED_PATH))
    expect(app.page).to_have_url(ON_SIGN_IN, timeout=30000)
    target = parse_qs(urlsplit(app.page.url).query).get("redirectTo", [""])[0]
    assert target == PROTECTED_PATH, f"redirectTo is {target!r}, expected {PROTECTED_PATH!r}"
    parity.observe("Route guard", app.key, "redirectTo", target)


@_case("AUTH-BF-015", "Sign-in returns the user to the page they asked for", "BF", "High",
       "Lands on the `redirectTo` page.")
def test_sign_in_honours_redirect(app, credentials):
    app.open_sign_in(f"?redirectTo={PROTECTED_PATH}")
    app.submit_sign_in(*credentials)
    expect(app.page).to_have_url(app.url(PROTECTED_PATH), timeout=30000)


@pytest.mark.security
@_case("AUTH-F-016", "Sign-in never redirects to another site", "F", "Critical",
       "After sign-in the browser is still on the frontend's own origin.")
@pytest.mark.parametrize("evil", ["https://example.invalid/x", "//example.invalid/x"], ids=["absolute", "protocol-relative"])
def test_no_open_redirect(app, credentials, evil):
    app.open_sign_in(f"?redirectTo={evil}")
    app.submit_sign_in(*credentials)
    app.page.wait_for_url(lambda url: SIGN_IN_PATH not in url, timeout=30000)
    assert _origin(app.page.url) == _origin(app.profile.url), f"Redirected off-site to {app.page.url}"


@pytest.mark.security
@_case("AUTH-BF-017", "A forged stored token does not open protected pages", "BF", "Critical",
       "Browser ends on sign-in.")
def test_forged_token_is_rejected(app, context):
    context.add_init_script(
        "sessionStorage.setItem('sec_access_token', 'forged.token.value');"
        "localStorage.setItem('auth_session', '1');"
    )
    app.page.goto(app.url(PROTECTED_PATH))
    expect(app.page).to_have_url(ON_SIGN_IN, timeout=30000)


@pytest.mark.smoke
@pytest.mark.security
@_case("AUTH-BF-018", "Logout ends the session in the browser and on the server", "BF", "Critical",
       "Sign-in page opens, token cleared and refused by the API, protected pages redirect.")
def test_logout(app, context, flow_config, credentials, anon_api):
    session = sign_in_context(context, flow_config.backend_url, app.profile.url, *credentials)
    app.open(HOME_PATH)

    with app.page.expect_response(is_api_call("/api/auth/logout/", "POST")) as info:
        app.log_out()
    assert info.value.status == 200, f"Logout returned HTTP {info.value.status}"
    expect(app.page).to_have_url(ON_SIGN_IN, timeout=30000)
    assert not app.stored_access_token(), "Access token survived logout in the browser."

    replay = anon_api.get("/api/auth/get-user-details/", auth=False,
                          headers={"Authorization": f"Bearer {session.access_token}"})
    assert replay.status_code == 401, f"Logged-out token still works: HTTP {replay.status_code}"

    app.page.goto(app.url(PROTECTED_PATH))
    expect(app.page).to_have_url(ON_SIGN_IN, timeout=30000)

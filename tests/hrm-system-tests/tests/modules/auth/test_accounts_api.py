"""
Password and account rules of `TCL-HRM-API`, checked with throwaway employees.

Each test hires its own employee, so a lockout or a changed password never touches the
HR account the run signs in with.
"""

from __future__ import annotations

import secrets

import pytest

from core.api_client import BackendApiClient
from core.people import EMPLOYEES, ok
from core.test_meta import flow_case

LOGIN = "/api/auth/login/"
ME = "/api/auth/get-user-details/"
CHANGE = "/api/auth/change-password/"
REFRESH = "/api/auth/token/refresh/"
LOGOUT = "/api/auth/logout/"
RESET_REQUEST = "/api/auth/password-reset/request/"
RESET_CONFIRM = "/api/auth/password-reset/confirm/"
AJAX = {"X-Requested-With": "XMLHttpRequest"}  # the anti-CSRF header the refresh cookie needs


def _case(tc_id: str, title: str, severity: str, endpoint: str, expected: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Authentication", submodule="Accounts",
        severity=severity, description=title, expected=expected, api_endpoint=endpoint,
        preconditions=("HR can create employees in the test company.",),
        steps=("HR creates an employee.", f"Call `{endpoint}` as described."),
    )


def _new_password() -> str:
    return f"Sq!{secrets.token_urlsafe(12)}7a"


@pytest.fixture
def fresh(people):
    """An employee who has not signed in yet, with the default password."""
    record = people.create("employee")
    return record["employee_id"], people.default_password(record["employee_id"])


def _first_login(base_url: str, employee_id: str, password: str):
    client = BackendApiClient(base_url)
    return client, client.login(employee_id, password)


@pytest.mark.smoke
@pytest.mark.security
@_case("AUTH-B-020", "A new employee must change the default password before anything else", "Critical",
       f"POST {LOGIN}", "Login answers `password_change_required` with a limited token and no refresh token; "
       "only change-password accepts it.")
def test_first_login_demands_a_new_password(flow_config, fresh):
    employee_id, default = fresh
    client, resp = _first_login(flow_config.backend_url, employee_id, default)
    body = resp.json()
    assert resp.status_code == 200 and body.get("password_change_required") is True, resp.text[:300]
    assert not body.get("refresh"), "A limited login must not come with a refresh token."

    refused = client.get(ME)
    assert refused.status_code in (401, 403), f"The limited token opened a normal endpoint: HTTP {refused.status_code}"

    password = _new_password()
    done = client.post(CHANGE, json_body={"current_password": default, "new_password": password,
                                          "confirm_new_password": password})
    assert done.status_code == 200, f"HTTP {done.status_code} {done.text[:300]}"

    assert BackendApiClient(flow_config.backend_url).login(employee_id, default).status_code == 401
    second = BackendApiClient(flow_config.backend_url)
    full = second.login(employee_id, password)
    assert full.status_code == 200 and not full.json().get("password_change_required")
    assert second.get(ME).status_code == 200


@pytest.mark.security
@_case("AUTH-B-021", "Change password refuses wrong, empty, mismatched, repeated and weak passwords", "High",
       f"POST {CHANGE}", "HTTP 400 with a message each time; the password does not change.")
@pytest.mark.parametrize("case, current, new, confirm, words", [
    ("wrong-current", "Wrong!12345", "{new}", "{new}", "incorrect"),
    ("mismatch", "{current}", "{new}", "{other}", "do not match"),
    ("same-as-current", "{current}", "{current}", "{current}", "different"),
    ("no-new", "{current}", "", "", "required"),
    ("no-current", "", "{new}", "{new}", "required"),
    ("too-short", "{current}", "Ab1!", "Ab1!", ""),
    ("only-digits", "{current}", "12345678901", "12345678901", ""),
], ids=lambda v: v if isinstance(v, str) and "-" in v else None)
def test_change_password_refusals(case, current, new, confirm, words, people):
    person = people.hire("employee")
    values = {"current": person.password, "new": _new_password(), "other": _new_password()}
    body = {"current_password": current.format(**values), "new_password": new.format(**values),
            "confirm_new_password": confirm.format(**values)}
    resp = person.api.post(CHANGE, json_body=body)
    assert resp.status_code == 400, f"{case}: HTTP {resp.status_code} {resp.text[:300]}"
    assert words in resp.json()["error"].lower(), resp.text[:300]
    again = BackendApiClient(person.api.base_url).login(person.employee_id, person.password)
    assert again.status_code == 200, "The password changed although the request was refused."


@pytest.mark.security
@_case("AUTH-B-022", "Changing the password ends the other sessions of that account", "High", f"POST {CHANGE}",
       "A token issued before the change is refused afterwards; the changing session continues.")
def test_password_change_ends_other_sessions(people, flow_config):
    person = people.hire("employee")
    other = BackendApiClient(flow_config.backend_url)
    assert other.login(person.employee_id, person.password).status_code == 200
    assert other.get(ME).status_code == 200

    password = _new_password()
    person.api.renew = None  # the stored password is about to change
    changed = ok(person.api.post(CHANGE, json_body={"current_password": person.password, "new_password": password,
                                                    "confirm_new_password": password}), "Change the password")
    assert other.get(ME).status_code == 401, "The older session still works after a password change."
    assert changed.get("access"), "The changing session got no fresh token."
    person.api.access_token = changed["access"]
    assert person.api.get(ME).status_code == 200, "The changing session ended with the old ones."


@pytest.mark.security
@_case("AUTH-B-023", "Password reset gives no hint whether the account exists and rejects a wrong code", "High",
       f"POST {RESET_REQUEST}", "The same 200 answer for a real and an unknown account; a wrong code is refused "
       "and the password stays.")
def test_password_reset_does_not_leak_or_accept_a_guess(fresh, anon_api, unknown_identifier, flow_config):
    employee_id, default = fresh
    known = anon_api.post(RESET_REQUEST, json_body={"identifier": employee_id}, auth=False)
    unknown = anon_api.post(RESET_REQUEST, json_body={"identifier": unknown_identifier}, auth=False)
    if 429 in (known.status_code, unknown.status_code):
        pytest.skip("The server allows 10 reset e-mails an hour from one address; this run used them up.")
    assert known.status_code == unknown.status_code == 200, f"{known.status_code} / {unknown.status_code}"
    assert known.json() == unknown.json(), "The answer differs for an existing account."

    guess = anon_api.post(RESET_CONFIRM, auth=False, json_body={
        "identifier": employee_id, "code": "000000", "new_password": _new_password()})
    assert guess.status_code == 400, f"A wrong code returned HTTP {guess.status_code} {guess.text[:300]}"
    assert BackendApiClient(flow_config.backend_url).login(employee_id, default).status_code == 200


@pytest.mark.security
@_case("AUTH-B-024", "Ten wrong passwords lock the account, even for the right password, and only that account", "Critical",
       f"POST {LOGIN}", "The 11th attempt returns HTTP 429; another account still signs in.")
def test_repeated_failures_lock_the_account(people, flow_config):
    victim, bystander = people.hire("employee"), people.hire("employee")
    client = BackendApiClient(flow_config.backend_url)
    for attempt in range(10):
        resp = client.post(LOGIN, json_body={"identifier": victim.employee_id, "password": f"Wrong!{attempt}x"}, auth=False)
        assert resp.status_code == 401, f"Attempt {attempt + 1}: HTTP {resp.status_code}"
    locked = client.post(LOGIN, json_body={"identifier": victim.employee_id, "password": victim.password}, auth=False)
    assert locked.status_code == 429, f"Right password after 10 failures: HTTP {locked.status_code} {locked.text[:200]}"
    assert BackendApiClient(flow_config.backend_url).login(bystander.employee_id, bystander.password).status_code == 200


@pytest.mark.smoke
@pytest.mark.security
@_case("AUTH-B-025", "An employee set Inactive cannot sign in, keep a token or refresh", "Critical", f"POST {LOGIN}",
       "Login 403 with the right password; the earlier token and refresh are refused.")
def test_inactive_employee_is_shut_out(people, hr_api, flow_config):
    person = people.hire("employee")
    person.api.renew = None  # a 401 is the result here, not a reason to sign in again
    refresh = person.api.refresh_token or ""
    assert person.api.get(ME).status_code == 200

    ok(hr_api.patch(f"{EMPLOYEES}/{person.employee_id}/update/", json_body={
        "employee_status": "Inactive", "employee_inactive_date": "2026-12-01"}), "Set the employee Inactive")

    resp = BackendApiClient(flow_config.backend_url).login(person.employee_id, person.password)
    assert resp.status_code == 403, f"HTTP {resp.status_code} {resp.text[:200]}"
    assert not resp.json().get("access")
    assert person.api.get(ME).status_code == 401, "The token still works for an inactive employee."
    if refresh:
        again = person.api.post(REFRESH, json_body={"refresh": refresh}, auth=False, headers=AJAX)
        assert again.status_code in (401, 403), f"Refresh for an inactive employee: HTTP {again.status_code}"


@pytest.mark.security
@_case("AUTH-B-026", "Refresh gives a new token only for a valid refresh token that was not logged out", "High",
       f"POST {REFRESH}", "200 and a new access token; 401 or 403 for a bad token and after logout.")
def test_refresh_rules(people, flow_config):
    person = people.hire("employee")
    person.api.renew = None
    anon = BackendApiClient(flow_config.backend_url)
    bad = anon.post(REFRESH, json_body={"refresh": "not-a-token"}, auth=False, headers=AJAX)
    assert bad.status_code in (401, 403), f"A made-up refresh token returned HTTP {bad.status_code}"
    assert not bad.json().get("access")

    good = person.api.post(REFRESH, json_body={}, auth=False, headers=AJAX)
    assert good.status_code == 200 and good.json().get("access"), f"HTTP {good.status_code} {good.text[:300]}"
    person.api.access_token = good.json()["access"]
    assert person.api.get(ME).status_code == 200

    assert person.api.post(LOGOUT, json_body={}).status_code == 200
    after = person.api.post(REFRESH, json_body={}, auth=False, headers=AJAX)
    assert after.status_code in (401, 403), f"Refresh after logout: HTTP {after.status_code} {after.text[:200]}"
    assert not after.json().get("access")

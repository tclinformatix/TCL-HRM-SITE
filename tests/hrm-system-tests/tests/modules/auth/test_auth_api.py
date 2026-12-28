"""Authentication contract of `TCL-HRM-API`, with no browser involved."""

from __future__ import annotations

import secrets

import pytest

from core.api_client import BackendApiClient
from core.test_meta import flow_case
from core.verdicts import advisories

LOGIN = "/api/auth/login/"
ME = "/api/auth/get-user-details/"
LOGOUT = "/api/auth/logout/"
REFRESH = "/api/auth/token/refresh/"


def _case(tc_id: str, title: str, severity: str, endpoint: str, expected: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Authentication", submodule="Auth API",
        severity=severity, description=title, expected=expected, api_endpoint=endpoint,
        preconditions=("HRM API is reachable.",), steps=(f"Call `{endpoint}` as described.",),
    )


def _signed_in(flow_config, credentials) -> BackendApiClient:
    api = BackendApiClient(flow_config.backend_url)
    resp = api.login(*credentials)
    assert resp.status_code == 200, f"Login failed: HTTP {resp.status_code} {resp.text[:300]}"
    return api


@pytest.mark.smoke
@_case("AUTH-B-001", "Empty login payload is rejected without tokens", "Critical", f"POST {LOGIN}", "HTTP 400, no token.")
def test_empty_payload_rejected(anon_api):
    resp = anon_api.post(LOGIN, json_body={}, auth=False)
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}: {resp.text[:300]}"
    assert not resp.json().get("access")


@pytest.mark.smoke
@_case("AUTH-B-002", "Unknown account is rejected without tokens", "Critical", f"POST {LOGIN}", "HTTP 401, no token.")
def test_unknown_account_rejected(anon_api, unknown_identifier):
    resp = anon_api.post(LOGIN, json_body={"identifier": unknown_identifier, "password": secrets.token_urlsafe(12)}, auth=False)
    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}: {resp.text[:300]}"
    assert not resp.json().get("access")


@pytest.mark.smoke
@pytest.mark.security
@_case("AUTH-B-003", "Login returns an access token and an HttpOnly refresh cookie", "Critical", f"POST {LOGIN}",
       "HTTP 200, `access` and `user` in the body, refresh cookie is HttpOnly.")
def test_login_issues_tokens(anon_api, credentials):
    resp = anon_api.post(LOGIN, json_body=dict(zip(("identifier", "password"), credentials, strict=True)), auth=False)
    assert resp.status_code == 200, f"Login failed: HTTP {resp.status_code} {resp.text[:300]}"
    body = resp.json()
    assert body.get("access") and body.get("user"), f"Unexpected body keys: {sorted(body)}"

    set_cookie = resp.headers.get("Set-Cookie", "")
    assert "httponly" in set_cookie.lower(), "Refresh cookie is missing or readable by JavaScript."
    if body.get("refresh"):
        advisories.add(
            "AUTH-REFRESH-IN-BODY",
            "Login also returns the refresh token in the JSON body, where page scripts can read it "
            "(`AUTH_RETURN_REFRESH_IN_BODY`, documented as a transition setting).",
        )


@pytest.mark.security
@_case("AUTH-B-004", "Protected endpoint refuses a missing or tampered token", "Critical", f"GET {ME}", "HTTP 401.")
@pytest.mark.parametrize("header", [None, "Bearer not-a-real-token"], ids=["no-token", "tampered"])
def test_protected_endpoint_refuses_bad_token(anon_api, header):
    resp = anon_api.get(ME, auth=False, headers={"Authorization": header} if header else None)
    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}: {resp.text[:300]}"


@pytest.mark.security
@_case("AUTH-B-005", "Logout revokes the access token on the server", "Critical", f"POST {LOGOUT}",
       "The same token returns 401 after logout.")
def test_logout_revokes_token(flow_config, credentials):
    api = _signed_in(flow_config, credentials)
    assert api.get(ME).status_code == 200
    resp = api.post(LOGOUT, json_body={})
    assert resp.status_code == 200, f"Logout failed: HTTP {resp.status_code} {resp.text[:300]}"
    after = api.get(ME)
    assert after.status_code == 401, f"Token still works after logout: HTTP {after.status_code}"


@pytest.mark.security
@_case("AUTH-B-006", "Cookie refresh works only with the anti-CSRF header", "High", f"POST {REFRESH}",
       "403 without `X-Requested-With`; 200 and a new access token with it.")
def test_refresh_requires_csrf_header(flow_config, credentials):
    api = _signed_in(flow_config, credentials)
    api.session.headers.pop("X-Requested-With", None)

    blocked = api.post(REFRESH, json_body={}, auth=False)
    assert blocked.status_code == 403, f"Cookie refresh without the header returned {blocked.status_code}."

    allowed = api.post(REFRESH, json_body={}, auth=False, headers={"X-Requested-With": "XMLHttpRequest"})
    assert allowed.status_code == 200, f"Refresh failed: HTTP {allowed.status_code} {allowed.text[:300]}"
    assert allowed.json().get("access")


def test_signed_in_user_can_load_dashboard_data(hr_api):
    details = hr_api.get("/api/auth/get-user-details/")
    assert details.status_code == 200, f"User details: HTTP {details.status_code}"
    assert details.json().get("user") or details.json().get("user_information"), "No user in the response."

    hr_api.fetch_feature_permissions()
    if hr_api.has_permission("analytics", "view"):
        manifest = hr_api.get("/api/dashboard/manifest/")
        assert manifest.status_code in (200, 304), f"Dashboard manifest: HTTP {manifest.status_code}"

"""
Fixtures for the suites under `tests/`.

Every test gets its own browser context, so no test depends on, or can break,
another one.
"""

from __future__ import annotations

import os
import secrets
from typing import Generator

import pytest
from playwright.sync_api import Browser, BrowserContext

from adapters import FrontendApp, adapter_for
from core import workspace
from core.api_client import BackendApiClient
from core.cleanup import sweep
from core.config import FlowConfig, assert_safe_target, writes_allowed
from core.entities import FIXTURE_COMPANY, Factory
from core.parity import parity
from core.people import ORG_NAME, ORG_PREFIX, People, Person, TestOrg
from core.session import sign_in_context
from core.ui_helpers import PageTelemetry
from tests.erp_fixtures import approvals, mark_erp_tests  # noqa: F401  (approvals is a fixture)


def pytest_generate_tests(metafunc: pytest.Metafunc) -> None:
    if "frontend" in metafunc.fixturenames:
        profiles = metafunc.config._flow_config.frontends  # type: ignore[attr-defined]
        metafunc.parametrize("frontend", profiles, ids=[p.key for p in profiles], scope="session")


def pytest_sessionfinish(session: pytest.Session, exitstatus: int) -> None:
    """A parity difference fails the run even when every individual test passed."""
    if parity.diffs() and session.exitstatus == pytest.ExitCode.OK:
        session.exitstatus = pytest.ExitCode.TESTS_FAILED


@pytest.fixture(scope="session", autouse=True)
def own_company(flow_config: FlowConfig, request: pytest.FixtureRequest) -> None:
    """FLOW_OWN_COMPANY=1: every suite works in one company made for the tests (core/workspace.py)."""
    if os.getenv("FLOW_OWN_COMPANY") == "1":
        assert_safe_target(flow_config.backend_url)
        full_flow = any("test_00_admin_to_employee" in item.nodeid for item in request.session.items)
        rerun = request.config.getoption("lf", False)
        workspace.ensure(flow_config, full_flow and not rerun and os.getenv("FLOW_NEW_COMPANY") != "0")


@pytest.fixture(scope="session")
def credentials(flow_config: FlowConfig, own_company):
    if not (flow_config.username and flow_config.password):
        pytest.skip("Set FLOW_HR_USERNAME and FLOW_HR_PASSWORD (tests/hrm-system-tests/.env or CI secrets).")
    return flow_config.username, flow_config.password


@pytest.fixture
def anon_api(flow_config: FlowConfig, pytestconfig: pytest.Config) -> BackendApiClient:
    client = BackendApiClient(flow_config.backend_url, timeout=flow_config.timeout_ms // 1000)
    pytestconfig._active_api = client  # type: ignore[attr-defined]
    return client


@pytest.fixture
def unknown_identifier() -> str:
    """Never the real account: repeated failed logins lock an identifier for 15 minutes."""
    return f"sqa_unknown_{secrets.token_hex(4)}@nexora.test"


@pytest.fixture
def telemetry() -> PageTelemetry:
    return PageTelemetry()


@pytest.fixture
def context(browser: Browser, flow_config: FlowConfig) -> Generator[BrowserContext, None, None]:
    ctx = browser.new_context(
        viewport={"width": flow_config.viewport_width, "height": flow_config.viewport_height}
    )
    ctx.set_default_timeout(flow_config.timeout_ms)
    yield ctx
    ctx.close()


@pytest.fixture
def page(context: BrowserContext, telemetry: PageTelemetry, pytestconfig: pytest.Config):
    p = context.new_page()
    telemetry.attach(p)
    pytestconfig._active_page = p  # type: ignore[attr-defined]
    yield p
    pytestconfig._active_page = None  # type: ignore[attr-defined]


@pytest.fixture
def app(frontend, page) -> FrontendApp:
    """A signed-out browser on the frontend under test."""
    return adapter_for(frontend, page)


@pytest.fixture
def signed_in_app(app: FrontendApp, context: BrowserContext, flow_config: FlowConfig, credentials) -> FrontendApp:
    """The same, with a fresh API session already in place (no UI sign-in)."""
    sign_in_context(context, flow_config.backend_url, app.profile.url, *credentials)
    return app


@pytest.fixture(scope="session")
def hr_api(flow_config: FlowConfig, credentials) -> BackendApiClient:
    client = BackendApiClient(flow_config.backend_url, timeout=flow_config.timeout_ms // 1000)
    resp = client.stay_signed_in(*credentials)
    assert resp.status_code == 200, f"Login failed: HTTP {resp.status_code} {resp.text[:300]}"
    return client


@pytest.fixture(scope="session", autouse=True)
def clean_first(request: pytest.FixtureRequest) -> None:
    """FLOW_CLEAN_FIRST=1 removes what earlier runs left behind, once, before anything is created.
    Off by default: on a shared server it would also remove the records of a run going on right now."""
    if os.getenv("FLOW_CLEAN_FIRST") != "1":
        return
    assert_safe_target(request.getfixturevalue("flow_config").backend_url)
    sweep(request.getfixturevalue("hr_api"), apply=True)
    os.environ["FLOW_CLEAN_FIRST"] = "0"  # a setup run started from inside this one must not clean again


@pytest.fixture(scope="session")
def admin_api(flow_config: FlowConfig) -> BackendApiClient:
    """The first-setup account: creates the company, the HR account and its permissions."""
    if not (flow_config.admin_username and flow_config.admin_password):
        pytest.skip("Set FLOW_ADMIN_USERNAME and FLOW_ADMIN_PASSWORD.")
    client = BackendApiClient(flow_config.backend_url, timeout=flow_config.timeout_ms // 1000)
    resp = client.stay_signed_in(flow_config.admin_username, flow_config.admin_password)
    assert resp.status_code == 200, f"Admin sign-in failed: HTTP {resp.status_code} {resp.text[:300]}"
    return client


@pytest.fixture(scope="session")
def factory(hr_api: BackendApiClient, flow_config: FlowConfig):
    f = Factory(hr_api)
    yield f
    f.cleanup(keep_data=flow_config.keep_data)


@pytest.fixture(scope="session")
def org(hr_api: BackendApiClient, credentials) -> TestOrg:
    """The permanent test company. HR work happens here, never in a real company."""
    return TestOrg(hr_api, credentials[0], name=os.getenv("FLOW_ORG_NAME") or ORG_NAME,
                   prefix=os.getenv("FLOW_ORG_PREFIX") or ORG_PREFIX)


@pytest.fixture(scope="session")
def people(hr_api: BackendApiClient, org: TestOrg, flow_config: FlowConfig):
    """Hires employees; they are deleted at the end of the run."""
    staff = People(hr_api, org)
    yield staff
    staff.cleanup(keep_data=flow_config.keep_data)


@pytest.fixture(scope="session")
def outsiders(hr_api: BackendApiClient, credentials, flow_config: FlowConfig):
    """Employees of ANOTHER company, which none of the test company's accounts may reach."""
    staff = People(hr_api, TestOrg(hr_api, credentials[0], name=FIXTURE_COMPANY, prefix="SQAFXB"))
    yield staff
    staff.cleanup(keep_data=flow_config.keep_data)


@pytest.fixture(scope="session")
def employee(people: People) -> Person:
    """An ordinary employee: self-service only."""
    return people.hire("employee")


@pytest.fixture(scope="session")
def readonly(people: People) -> Person:
    """Sees the HR screens, changes nothing."""
    return people.hire("readonly")


@pytest.fixture(scope="session")
def md(people: People) -> Person:
    """Managing Director: sees everything and approves, but does not edit HR records."""
    return people.hire("md")


# A new database is empty, so the flows run in the order a company uses the system.
FLOW_ORDER = ("onboarding", "hr_setup", "loan_settlement", "self_service", "signatory_rules", "hr_cycle")


def _run_order(item) -> int:
    path = item.nodeid.replace("\\", "/")
    if "/roles/" in path:
        return 0
    return next((n for n, name in enumerate(FLOW_ORDER, start=2) if f"/flows/{name}/" in path), 1)


def pytest_collection_modifyitems(config: pytest.Config, items: list) -> None:
    """On a shared server only the tests marked `readonly` run, unless writing is allowed.

    Approval tests wait for new employees to reach the ERP. Run them before the folders that
    create dozens of employees, so the ERP's sync queue is short when they start."""
    mark_erp_tests(items)
    url = config._flow_config.backend_url  # type: ignore[attr-defined]
    if not writes_allowed(url):
        allowed = ["readonly"]
        if os.getenv("FLOW_SMOKE_WRITES") == "1":  # only the tests that delete what they create
            allowed.append("smoke_crud")
        keep = [item for item in items if any(item.get_closest_marker(m) for m in allowed)]
        dropped = [item for item in items if item not in keep]
        if dropped:
            config.hook.pytest_deselected(items=dropped)
            items[:] = keep
            reporter = config.pluginmanager.get_plugin("terminalreporter")
            if reporter is not None:
                reporter.write_line(
                    f"\nREAD-ONLY: {url} is shared, so {len(dropped)} tests that create or change records are left out."
                    "\nRun them on a temporary local database: python tools/local_stack.py -- tests")
    items.sort(key=_run_order)

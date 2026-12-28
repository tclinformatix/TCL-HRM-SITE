"""
HR setup flows. Each class is one flow, each method one step, in order.

* HR signs in through the sign-in screen at the start of a flow and signs out at the end.
* If a step fails, the rest of THAT flow is skipped (what they need is missing), except signing out;
  other flows run.
* Setup is kept in the permanent test company: a step creates what is missing and otherwise
  opens the saved record, checks the form shows what is stored, and saves it again.
"""

from __future__ import annotations

import pytest

from adapters import adapter_for
from core.test_meta import flow_case
from core.ui_helpers import PageTelemetry

from .desk import Desk


def step(tc_id: str, title: str, *, module: str, route: str = "", endpoint: str = ""):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module=module, submodule="HR setup flow", severity="Critical",
        description=title, expected=title, route=route, api_endpoint=endpoint,
        preconditions=("HR can sign in; the earlier steps of this flow passed.",),
        steps=("HR does this on the screen; the saved result is checked through the API.",),
    )


@pytest.fixture(scope="class")
def desk(browser, frontend, flow_config, hr_api, org):
    """One browser for the whole flow, signed out at the start."""
    ctx = browser.new_context(viewport={"width": flow_config.viewport_width, "height": flow_config.viewport_height})
    ctx.set_default_timeout(flow_config.timeout_ms)
    page = ctx.new_page()
    PageTelemetry().attach(page)
    yield Desk(adapter_for(frontend, page), hr_api, org, may_use_backup=True)
    ctx.close()

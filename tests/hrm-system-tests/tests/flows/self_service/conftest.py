"""
Employee self-service flows. Each class is one request type, each method one step, in order.

* The employee signs in on the sign-in screen, files the request on the "My ..." page and signs out
  at the end. The two signatories (layer 1, then layer 2) work in browsers of their own.
* Every flow rejects a first request and approves a second one, layer by layer.
* If a step fails, the rest of THAT flow is skipped, except signing out; other flows run.
"""

from __future__ import annotations

from typing import Dict

import pytest

from adapters import adapter_for
from core.people import People, Person
from core.session import sign_in_context
from core.test_meta import flow_case
from core.ui_helpers import PageTelemetry

from ..hr_setup.desk import Desk


def step(tc_id: str, title: str, *, module: str, route: str = "", endpoint: str = ""):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module=module, submodule="Employee self-service flow",
        severity="Critical", description=title, expected=title, route=route, api_endpoint=endpoint,
        preconditions=("The earlier steps of this flow passed.",),
        steps=("The employee or a signatory does this on the screen; the result is checked through the API.",),
    )


class Screens:
    """One browser per person in a flow. The employee signs in on the screen; signatories are
    already signed in, since their sign-in is not what the flow is about."""

    def __init__(self, browser, frontend, flow_config, org):
        self.browser, self.frontend, self.config, self.org = browser, frontend, flow_config, org
        self.open_desks: Dict[str, Desk] = {}
        self._contexts = []

    def _context(self):
        ctx = self.browser.new_context(viewport={"width": self.config.viewport_width,
                                                 "height": self.config.viewport_height})
        ctx.set_default_timeout(self.config.timeout_ms)
        self._contexts.append(ctx)
        return ctx

    def signed_out(self, person: Person, who: str = "employee") -> Desk:
        page = self._context().new_page()
        PageTelemetry().attach(page)
        desk = Desk(adapter_for(self.frontend, page), person.api, self.org, may_use_backup=who == "hr")
        self.open_desks[who] = desk
        return desk

    def signed_in(self, person: Person, who: str) -> Desk:
        if who in self.open_desks:
            return self.open_desks[who]
        ctx = self._context()
        sign_in_context(ctx, self.config.backend_url, self.frontend.url, person.employee_id, person.password)
        page = ctx.new_page()
        PageTelemetry().attach(page)
        desk = Desk(adapter_for(self.frontend, page), person.api, self.org, may_use_backup=who == "hr")
        self.open_desks[who] = desk
        return desk

    def close(self) -> None:
        for ctx in self._contexts:
            ctx.close()


@pytest.fixture(scope="class")
def screens(browser, frontend, flow_config, org):
    s = Screens(browser, frontend, flow_config, org)
    yield s
    s.close()


# What a signatory needs to open and decide each request type's HR screen.
MANAGEMENT = (
    "employee-working-location-transfer-management", "attendance-regularization", "employee-leave-management",
    "hr-encashment", "employee-resignation-management", "employee-salary-increment-management",
    "employee-investment-management", "loan-management", "salary-advance-management",
    "employee-termination-management", "hr-salary-appraisal",
    "employee-payroll-payment-collection", "emergency-advance-payout",
)


def _signatory(people: People) -> Person:
    # staging (21 Dec): an employee with the last name "Md" did not reach the ERP, others did
    person = people.hire("md", employee_last_name="Director")
    people.grant(person.employee_id, MANAGEMENT, ("view", "approve", "reject", "override"))
    return person


@pytest.fixture(scope="session")
def layer1(people: People) -> Person:
    """First-layer signatory of every request type."""
    return _signatory(people)


@pytest.fixture(scope="session")
def layer3(people: People) -> Person:
    """A third signatory, for rules that need a layer after the second. Hired with the others:
    a signatory hired late waits behind every earlier hire in the ERP's sync queue."""
    return _signatory(people)


@pytest.fixture(scope="session")
def layer2(people: People, layer3) -> Person:
    """Second and last layer: the final signatory."""
    return _signatory(people)

"""
The approval flow for a request HR raises for an employee (termination, salary appraisal). Each request
type only says where its screens are and how HR fills its form.

01 HR signs in  02 HR raises and submits it (pending)  03 layer 1 rejects, layer 2 gets nothing
04 HR raises one for another employee, layer 1 approves (still pending)  05 layer 2 approves  99 sign out
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Callable, Dict, Optional

import pytest
from playwright.sync_api import expect

from core.people import Person, ok
from core.waits import wait_for_idle_ui

from . import sign
from .conftest import step
from .flow import Context


@dataclass
class HrRequest:
    code: str
    module: str
    name: str
    task: str  # the ERP's request type
    route: str
    heading: str
    details: str  # the record's details URL, with {pk}
    file: Callable[[Any, Context], Dict[str, Any]]  # (HR's desk, ctx) -> the saved draft
    discard: Callable[[Any, int], Any]  # (HR's API, pk) takes the first, refused draft out of the way
    status: str = "status"
    prepare: Optional[Callable[[Context], None]] = None


def hr_request_flow(spec: HrRequest) -> type:
    def case(n: int, title: str, endpoint: str = ""):
        return step(f"ESS-{spec.code}-{n:02d}", title, module=spec.module, route=f"/{spec.route}", endpoint=endpoint)

    def read(ctx: Context, pk: int) -> Dict[str, Any]:
        return ok(ctx.hr_api.get(spec.details.format(pk=pk)), f"Read the {spec.name}")

    def on_record(screens, person, who: str, pk: int):
        desk = screens.signed_in(person, who)
        desk.app.open(f"/{spec.route}/{pk}?company={desk.company_id}&company_id={desk.company_id}")
        wait_for_idle_ui(desk.page)
        return desk

    def raise_and_submit(screens, ctx: Context, registering: bool = False) -> int:
        """A new employee each time: one open request per person."""
        ctx.staff = ctx.people.hire("employee")
        if spec.prepare:
            spec.prepare(ctx)
        desk = screens.open_desks["hr"]
        desk.open(spec.route, spec.heading)
        created = spec.file(desk, ctx)
        pk = created.get("data", created)["id"]
        desk.app.open(f"/{spec.route}/{pk}?company={desk.company_id}&company_id={desk.company_id}")
        wait_for_idle_ui(desk.page)
        resp = sign.submit(desk, f"{pk}/submit", check=not registering)
        if registering:  # refused for want of an engine, which is how the ERP learns the type
            assert resp.status == 400 and "engine" in resp.text(), f"HTTP {resp.status} {resp.text()[:300]}"
            spec.discard(ctx.hr_api, pk)
        else:
            sign.wait_for(lambda: read(ctx, pk), spec.status, "Pending")
        return pk

    @pytest.fixture(scope="class")
    def ctx(self, org, hr_api, credentials, people) -> Context:
        return Context(org, hr_api, credentials, people, data={})

    @case(1, "HR signs in on the sign-in screen")
    def test_01_hr_signs_in(self, screens, ctx, approvals, layer1, layer2):
        hr = Person("hr", ctx.credentials[0], ctx.credentials[1], ctx.hr_api)
        desk = screens.signed_out(hr, "hr")
        desk.app.open_sign_in()
        desk.app.submit_sign_in(*ctx.credentials)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)
        if not approvals.knows(spec.task):  # only ever on a fresh backend
            raise_and_submit(screens, ctx, registering=True)
        approvals.route(spec.task, layer1, layer2)

    @case(2, f"HR raises a {spec.name} and submits it; it is pending")
    def test_02_raise(self, screens, ctx):
        type(self).first = raise_and_submit(screens, ctx)

    @case(3, "Layer 1 rejects it with a comment; layer 2 is offered nothing", "POST /api/signatory/<id>/reject/")
    def test_03_layer1_rejects(self, screens, ctx, layer1, layer2):
        if not hasattr(self, "first"):
            pytest.skip("HR could not raise the request in the earlier step.")
        desk = on_record(screens, layer1, "layer1", self.first)
        offered = sign.offered(desk)
        assert "Approve" in offered and "Reject" in offered, f"Layer 1 is offered {offered}"
        sign.decide(desk, "Reject", "SQA flow: not this time")
        sign.wait_for(lambda: read(ctx, self.first), spec.status, "Rejected")
        final = on_record(screens, layer2, "layer2", self.first)
        assert not {"Approve", "Reject"} & set(sign.offered(final)), "Layer 2 can still decide a rejected request."

    @case(4, "HR raises another; layer 1 approves and it waits for layer 2", "POST /api/signatory/<id>/approve/")
    def test_04_layer1_approves(self, screens, ctx, layer1):
        type(self).second = raise_and_submit(screens, ctx)
        desk = on_record(screens, layer1, "layer1", self.second)
        sign.decide(desk, "Approve", "SQA flow: fine by me")
        status = str(read(ctx, self.second)[spec.status])
        assert status.lower() == "pending", f"One layer of two approved, yet the request is {status}."

    @case(5, "Layer 2 approves; the request is approved", "POST /api/signatory/<id>/approve/")
    def test_05_layer2_approves(self, screens, ctx, layer2):
        if not hasattr(self, "second"):
            pytest.skip("HR could not raise the request in the earlier step.")
        desk = on_record(screens, layer2, "layer2", self.second)
        desk.page.reload()
        offered = sign.offered(desk)
        assert "Approve" in offered, f"Layer 2 is offered {offered}"
        sign.decide(desk, "Approve", "SQA flow: approved")
        sign.wait_for(lambda: read(ctx, self.second), spec.status, "Approved")

    @case(99, "HR signs out")
    def test_99_hr_signs_out(self, screens):
        if "hr" not in screens.open_desks:
            pytest.skip("HR never signed in.")
        screens.open_desks["hr"].sign_out()

    methods = {f.__name__: f for f in (
        test_01_hr_signs_in, test_02_raise, test_03_layer1_rejects, test_04_layer1_approves,
        test_05_layer2_approves, test_99_hr_signs_out)}
    methods["ctx"] = ctx
    return pytest.mark.self_service(type(f"Test{spec.code.title()}Flow", (), methods))

"""
The one flow every ERP-routed request goes through; each request type only says where its screens
are and how its form is filled.

01 sign in  02 file (pending)  03 layer 1 rejects, layer 2 gets nothing  04 employee sees it
05 file again, layer 1 approves (still pending)  06 layer 2 approves  99 sign out
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict, Optional, Tuple

import pytest
from playwright.sync_api import expect

from core.people import ok
from core.waits import wait_for_idle_ui

from . import sign
from .conftest import step

EMP = "/api/employee/employee"
PAY = "/api/service_payroll"
EMPLOYEE_ACTIONS = ("view", "create", "update", "submit", "cancel")


@dataclass
class Request:
    code: str
    module: str
    name: str
    task: str  # the ERP's request type
    my_route: str
    my_heading: str
    hr_route: str
    mine: str  # the employee's details URL, with {pk}
    managed: str  # HR's details URL, with {pk}
    features: Tuple[str, ...]  # what the employee needs for the "My" page
    file: Callable[[Any, "Context", bool], Dict[str, Any]]  # (desk, ctx, second) -> the saved record
    status: str = "status"
    prepare: Optional[Callable[["Context"], None]] = None
    effect: Optional[Callable[["Context", int], None]] = None  # what approval must have changed
    defect: str = ""  # a known product defect that stops the first request: the step is a strict xfail
    kept: bool = False  # filed by the permanent employee, whose history a new hire cannot have
    fresh: bool = False  # always a new hire: approving it ends or changes their employment
    # what the screen's request body needs before the API accepts it (used when filing on screen fails)
    repair: Callable[[Dict[str, Any]], Dict[str, Any]] = lambda body: body


@dataclass
class Context:
    org: Any
    hr_api: Any
    credentials: Tuple[str, str]
    people: Any
    staff: Any = None
    data: Optional[Dict[str, Any]] = None


def rows(body: Any) -> list:
    if isinstance(body, dict):
        body = body.get("results", body.get("data", []))
    return body if isinstance(body, list) else body.get("results", [])


_setup_attempted = False


def build_setup_once() -> None:
    """Run the HR setup flows (they create and keep what the other flows need). Opt-in: FLOW_AUTO_SETUP=1.

    Runs at most once per session, as a child pytest run, so a flow can be started on its own.
    """
    global _setup_attempted
    if _setup_attempted:
        return
    _setup_attempted = True
    setup_dir = Path(__file__).resolve().parents[1] / "hr_setup"
    root = Path(__file__).resolve().parents[3]
    subprocess.run([sys.executable, "-m", "pytest", str(setup_dir), "-q", "-p", "no:cacheprovider"], cwd=root, check=False)


def lookup(api, url: str, text: str, **params) -> Dict[str, Any]:
    """The record of a list that has `text` as one of its values (kept setup from the HR flows).

    Missing: with FLOW_AUTO_SETUP=1 the HR setup flows are run once to create it; otherwise the test
    is skipped and says which command creates it.
    """
    def search():
        return next((r for r in rows(ok(api.get(url, params={"page_size": 100, **params}), url)) if text in r.values()),
                    None)

    found = search()
    if found is None and os.getenv("FLOW_AUTO_SETUP") == "1":
        build_setup_once()
        found = search()
    if found is None:
        pytest.skip(f"'{text}' is missing in the test company. Run `pytest tests/flows/hr_setup` first, "
                    "or set FLOW_AUTO_SETUP=1 to build it automatically.")
    return found


def ensure_attendance_settings(ctx: Context) -> None:
    """HR cannot record attendance in a company with no settings (a new one, before HR setup has run)."""
    api, company = ctx.hr_api, ctx.org.company["id"]
    found = api.get("/api/service_attendance/attendance-settings/get-attendance-settings/", params={"company_id": company})
    if found.status_code == 200 and "standard_work_hours" in found.text:
        return
    ok(api.post("/api/service_attendance/attendance-settings/create/", json_body={
        "company": company, "standard_work_hours": "8", "tracking_methods": ["manual"],
        "working_days": ["sunday", "monday", "tuesday", "wednesday", "thursday"]}), "Create the attendance settings")


def assign_salary(ctx: Context, amount: str = "25000") -> Dict[str, Any]:
    """Raises and advances start from a current salary."""
    structure = lookup(ctx.hr_api, f"{PAY}/salary-structures/fetch-all/", "SQA Operator Structure",
                       company_id=ctx.org.company["id"])
    answer = ctx.hr_api.post(f"{PAY}/employee-salary-structures/create/", json_body={
        "employee": ctx.staff.employee_id, "salary_structure": structure["id"], "salary_amount": amount,
        "effective_from": "2026-01-01", "company": ctx.org.company["id"]})
    if answer.status_code == 400:  # the same employee already has one from an earlier flow or run
        held = rows(ok(ctx.hr_api.get(f"{PAY}/employee-salary-structures/fetch-all/", params={
            "company_id": ctx.org.company["id"], "search": ctx.staff.employee_id}), "Their salary"))
        if held:
            return structure
    ok(answer, "Assign a salary")
    return structure


def request_flow(spec: Request) -> type:
    def case(n: int, title: str, route: str = spec.my_route, endpoint: str = ""):
        return step(f"ESS-{spec.code}-{n:02d}", title, module=spec.module, route=f"/{route}", endpoint=endpoint)

    def read(person, url: str, pk: int) -> Dict[str, Any]:
        return sign.details(person, url.format(pk=pk))

    def file_by_api(ctx: Context, sent: list) -> Optional[int]:
        """The same request the screen tried to send, repaired, filed and submitted through the API."""
        if not sent:
            return None
        url = sent[-1].url.split("?")[0]
        url = url[url.index("/api/"):]
        try:
            body = sent[-1].post_data_json
        except Exception:  # a form with a file upload is not JSON: keep the screen's own error
            return None
        answer = ctx.staff.api.post(url, json_body=spec.repair(body))
        if answer.status_code not in (200, 201):
            return None
        created = answer.json()
        created = created.get("data", created)
        if str(created.get(spec.status, "draft")).lower() == "draft":
            ok(ctx.staff.api.post(spec.mine.format(pk=created["id"]).replace("details/", "submit/")), "Submit through the API")
        sign.wait_for(lambda: read(ctx.staff, spec.mine, created["id"]), spec.status, "Pending")
        return created["id"]

    def file_or_seed(screens, ctx: Context, second: bool, registering: bool):
        """(id, error): when the screen fails, the record is made through the API so later steps can
        still be tested. The caller raises `error` at its end, so the step stays failed."""
        desk = screens.open_desks["employee"]
        sent: list = []

        def keep(request):
            if request.method == "POST" and request.url.split("?")[0].rstrip("/").endswith("/create"):
                sent.append(request)

        desk.page.on("request", keep)
        try:
            return file_and_submit(screens, ctx, second, registering), None
        except Exception as error:
            pk = None if registering else file_by_api(ctx, sent)
            if pk is None:
                raise
            return pk, error
        finally:
            desk.page.remove_listener("request", keep)

    def file_and_submit(screens, ctx: Context, second: bool, registering: bool = False) -> int:
        desk = screens.open_desks["employee"]
        desk.open(spec.my_route, spec.my_heading)
        created = spec.file(desk, ctx, second)
        created = created.get("data", created)
        pk = created["id"]
        if str(created.get(spec.status, "draft")).lower() == "draft":
            wait_for_idle_ui(desk.page)
            if not desk.page.get_by_role("button", name=sign.SUBMIT).count():
                desk.app.open(f"/{spec.my_route}/{pk}?company={desk.company_id}")
                wait_for_idle_ui(desk.page)
            resp = sign.submit(desk, f"{pk}/submit", check=not registering)
            if registering:  # refused for want of an engine, which is how the ERP learns the type
                assert resp.status == 400 and "engine" in resp.text(), f"HTTP {resp.status} {resp.text()[:300]}"
                # some types allow one open draft only, so take this one out of the way
                cancel = spec.mine.format(pk=pk).replace("details/", "cancel/")
                if ctx.staff.api.patch(cancel, json_body={}).status_code == 405:  # some modules take POST
                    ctx.staff.api.post(cancel)
                return pk
        sign.wait_for(lambda: read(ctx.staff, spec.mine, pk), spec.status, "Pending")
        return pk

    def on_hr_page(screens, person, who: str, pk: int):
        desk = screens.signed_in(person, who)
        desk.app.open(f"/{spec.hr_route}/{pk}?company={desk.company_id}&company_id={desk.company_id}")
        wait_for_idle_ui(desk.page)
        return desk

    @pytest.fixture(scope="class")
    def ctx(self, org, hr_api, credentials, people) -> Context:
        context = Context(org, hr_api, credentials, people, data={})
        if spec.kept:
            context.staff = people.kept(credentials[1])
        else:
            context.staff = people.hire("employee") if spec.fresh else people.self_service()
        people.grant(context.staff.employee_id, spec.features, EMPLOYEE_ACTIONS)
        if spec.prepare:
            spec.prepare(context)
        return context

    @case(1, "The employee signs in on the sign-in screen", "auth/sign-in")
    def test_01_employee_signs_in(self, screens, ctx, approvals, layer1, layer2):
        desk = screens.signed_out(ctx.staff)
        desk.app.open_sign_in()
        desk.app.submit_sign_in(ctx.staff.employee_id, ctx.staff.password)
        expect(desk.page).not_to_have_url(re.compile(r"/auth/"), timeout=45000)
        if not approvals.knows(spec.task):  # only ever on a fresh backend
            file_and_submit(screens, ctx, False, registering=True)
        approvals.route(spec.task, layer1, layer2)

    @case(2, f"The employee files a {spec.name} request; it is pending")
    def test_02_first_request(self, request, screens, ctx):
        if spec.defect:
            request.applymarker(pytest.mark.xfail(strict=True, reason=spec.defect))
        type(self).first, error = file_or_seed(screens, ctx, False, False)
        if error:
            type(self)._recovered = request.node.name
            raise error

    @case(3, "Layer 1 rejects it with a comment; layer 2 is offered nothing", spec.hr_route,
          "POST /api/signatory/<id>/reject/")
    def test_03_layer1_rejects(self, screens, ctx, layer1, layer2):
        desk = on_hr_page(screens, layer1, "layer1", self.first)
        offered = sign.offered(desk)
        assert "Approve" in offered and "Reject" in offered, f"Layer 1 is offered {offered}"
        sign.decide(desk, "Reject", "SQA flow: not this time")
        sign.wait_for(lambda: read(layer1, spec.managed, self.first), spec.status, "Rejected")
        final = on_hr_page(screens, layer2, "layer2", self.first)
        assert not {"Approve", "Reject"} & set(sign.offered(final)), "Layer 2 can still decide a rejected request."

    @case(4, "The employee sees the request rejected")
    def test_04_employee_sees_rejection(self, screens, ctx):
        desk = screens.open_desks["employee"]
        assert str(read(ctx.staff, spec.mine, self.first)[spec.status]).lower() == "rejected"
        desk.open(spec.my_route, spec.my_heading)
        shown = desk.page.get_by_text(re.compile(r"^\s*Rejected\s*$", re.I)).locator("visible=true")
        if not shown.count():  # card-style pages list only open requests; the details page has the status
            desk.app.open(f"/{spec.my_route}/{self.first}?company={desk.company_id}")
        expect(shown.first).to_be_visible()

    @case(5, "The employee files again; layer 1 approves and it waits for layer 2", spec.hr_route,
          "POST /api/signatory/<id>/approve/")
    def test_05_layer1_approves(self, request, screens, ctx, layer1):
        if spec.defect:
            request.applymarker(pytest.mark.xfail(strict=True, reason=spec.defect))
        type(self).second, error = file_or_seed(screens, ctx, True, False)
        desk = on_hr_page(screens, layer1, "layer1", self.second)
        sign.decide(desk, "Approve", "SQA flow: fine by me")
        status = str(read(layer1, spec.managed, self.second)[spec.status])
        assert status.lower() == "pending", f"One layer of two approved, yet the request is {status}."
        desk.page.reload()
        assert not {"Approve", "Reject"} & set(sign.offered(desk)), "Layer 1 can still decide after approving."
        if error:
            type(self)._recovered = request.node.name
            raise error

    @case(6, "Layer 2 approves; the request is approved", spec.hr_route, "POST /api/signatory/<id>/approve/")
    def test_06_layer2_approves(self, screens, ctx, layer2):
        desk = on_hr_page(screens, layer2, "layer2", self.second)
        desk.page.reload()
        offered = sign.offered(desk)
        assert "Approve" in offered, f"Layer 2 is offered {offered}"
        sign.decide(desk, "Approve", "SQA flow: approved")
        sign.wait_for(lambda: read(ctx.staff, spec.mine, self.second), spec.status, "Approved")
        if spec.effect:
            spec.effect(ctx, self.second)

    @case(99, "The employee signs out", "auth/sign-in")
    def test_99_employee_signs_out(self, screens):
        if "employee" not in screens.open_desks:
            pytest.skip("The employee never signed in.")
        screens.open_desks["employee"].sign_out()

    methods = {f.__name__: f for f in (
        test_01_employee_signs_in, test_02_first_request, test_03_layer1_rejects, test_04_employee_sees_rejection,
        test_05_layer1_approves, test_06_layer2_approves, test_99_employee_signs_out)}
    methods["ctx"] = ctx
    return pytest.mark.self_service(type(f"Test{spec.code.title()}Flow", (), methods))

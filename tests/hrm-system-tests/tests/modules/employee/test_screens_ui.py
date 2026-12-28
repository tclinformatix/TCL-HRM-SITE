"""The employee screens (old frontend, new frontend alike): list, details, edit, delete, add, hierarchy, bulk upload,
and what each kind of account is shown."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from core.bulk import employee_workbook
from core.employee_data import SECTIONS
from core.entities import ENTITIES
from core.parity import parity
from core.people import EMPLOYEES, ok
from core.session import sign_in_context
from core.ui_helpers import select_dropdown_by_label
from core.waits import poll, wait_for_idle_ui

from .cases import case
from .test_bulk_api import BULK, _delete, _ids, _row

COLUMNS = ["#", "ID", "Employee Info", "Department", "Designation", "Working Location", "Joining Date", "Status", "Actions"]
HIER = "/api/employee/employee-hierarchy"


def _list_path(org) -> str:
    return f"/employees/employee-list?company_id={org.company['id']}"


def _details_path(org, employee_id: str) -> str:
    return f"/employees/{employee_id}?company={org.company['id']}"


def _open(app, path: str) -> None:
    app.open(path)
    wait_for_idle_ui(app.page)


def _titled(page, title: str) -> None:
    """The page title: a heading, or (newer layout) the tab in the top bar."""
    tab = page.get_by_role("banner").get_by_role("link", name=title)
    expect(page.get_by_role("heading", name=title).or_(tab).first).to_be_visible()


def _search(page, text: str) -> None:
    box = page.get_by_placeholder(re.compile("Search By (Employee )?ID", re.I))
    with page.expect_response(lambda r: "fetch-employees" in r.url and "search=" in r.url):
        box.fill(text)


def _sign_in_as(app, context, flow_config, person) -> None:
    sign_in_context(context, flow_config.backend_url, app.profile.url, person.employee_id, person.password)


def _button(page, name: str):
    return page.get_by_role("button", name=re.compile(rf"^{re.escape(name)}$"))


@pytest.mark.smoke
@case("EMP-BF-001", "The list shows the company's active employees with the right columns, a matching count and a working search",
      submodule="List screen", severity="Critical", endpoint="GET /api/employee/employee/fetch-employees/")
def test_list_screen(signed_in_app, hr_api, org, people):
    app = signed_in_app
    live = people.create("employee", employee_first_name="SQAFlowVisible")["employee_id"]
    gone = people.create("employee", employee_first_name="SQAFlowHidden", employee_status="Resigned",
                         employee_resigned_date="2026-06-01")["employee_id"]
    _open(app, _list_path(org))
    page = app.page
    _titled(page, "Employee List")
    expect(page.locator("table:visible th").filter(has_text=re.compile(r"\S")).first).to_be_visible()
    assert [t.strip() for t in page.locator("table:visible th").all_inner_texts()] == COLUMNS
    expect(page.get_by_text("Active", exact=True).first).to_be_visible()  # the status filter

    wanted = ok(hr_api.get(f"{EMPLOYEES}/fetch-employees/", params={
        "company_id": org.company["id"], "status": "Active"}), "Active employees")["count"]
    expect(page.get_by_text(re.compile(rf"\b{wanted} records?\b"))).to_be_visible()

    _search(page, live)
    rows = page.locator("table:visible tbody tr")
    expect(rows).to_have_count(1)
    expect(rows.first).to_contain_text(live)
    for text in ("SQAFlowVisible", org.department["name"], org.designations["employee"]["title"], org.location["name"],
                 "01-01-2026", "Active"):
        expect(rows.first).to_contain_text(text)

    _search(page, gone)  # the screen shows Active employees unless the filter is changed
    expect(rows.first).to_have_text(re.compile(r"No .* found", re.I))
    parity.observe("Employee list", app.key, "columns", COLUMNS)


@case("EMP-BF-002", "The details page shows what is saved, section by section", submodule="Details screen",
      severity="Critical", endpoint="GET /api/employee/employee/<id>/detail/")
def test_details_screen(signed_in_app, hr_api, org, people):
    app = signed_in_app
    employee_id = people.create("employee", employee_first_name="SQAFlowDetail")["employee_id"]
    saved = {}
    for key in ("personal", "contact", "bank"):
        saved[key] = SECTIONS[key].body(employee_id)
        ok(hr_api.post(SECTIONS[key].url("create"), json_body=saved[key]), f"Save {key}")
    _open(app, _details_path(org, employee_id))
    page, body = app.page, app.page.locator("body")
    for text in ("SQAFlowDetail Employee", f"Employee ID: {employee_id}", org.company["name"], org.department["name"],
                 org.designations["employee"]["title"], org.location["name"], "Jan 01, 2026", "Active"):
        expect(body).to_contain_text(text)
    for text in ("Female", "Apr 05, 1992", "Sqa Father", "Sqa Mother", "Single", "Islam", "O+"):
        expect(body).to_contain_text(text)

    for section, values in (("Contact & Address", [saved["contact"]["employee_present_address"], saved["contact"]["employee_personal_contact_no"],
                                                   saved["contact"]["employee_office_email"]]),
                            ("Bank Details", [saved["bank"]["bank_name"], saved["bank"]["account_number"], saved["bank"]["branch_name"]])):
        page.get_by_role("button", name="Switch Section").click()
        page.locator(".dropdown-menu:visible").get_by_text(section, exact=True).click()
        for value in values:
            expect(body).to_contain_text(value)


@case("EMP-BF-003", "Editing a name on the details page saves it; cancelling discards it", submodule="Details screen",
      endpoint="PATCH /api/employee/employee/<id>/update/")
def test_inline_edit(signed_in_app, hr_api, org, people):
    app = signed_in_app
    employee_id = people.create("employee")["employee_id"]
    _open(app, _details_path(org, employee_id))
    page = app.page

    def middle_name():
        return ok(hr_api.get(f"{EMPLOYEES}/{employee_id}/detail/"), "Read")["employee_middle_name"]

    page.get_by_role("button", name="Edit Info").first.click()
    page.get_by_placeholder("Enter Middle Name").fill("Discarded")
    page.get_by_role("button", name="Cancel").click()
    assert middle_name() in (None, ""), "Cancel still saved the change."
    expect(page.get_by_placeholder("Enter Middle Name")).to_have_count(0)

    page.get_by_role("button", name="Edit Info").first.click()
    page.get_by_placeholder("Enter Middle Name").fill("Kept")
    with page.expect_response(lambda r: r.request.method in ("PATCH", "PUT") and f"/{employee_id}/update/" in r.url) as sent:
        page.get_by_role("button", name="Save", exact=True).click()
    assert sent.value.status == 200, f"HTTP {sent.value.status} {sent.value.text()[:300]}"
    assert middle_name() == "Kept"
    expect(page.get_by_text("SQAFlow Kept Employee").first).to_be_visible()


@case("EMP-BF-004", "A status change made by HR shows on the screen and moves the employee out of the active list",
      submodule="Details screen", endpoint="PATCH /api/employee/employee/<id>/update/")
def test_status_shows_on_screen(signed_in_app, hr_api, org, people):
    app = signed_in_app
    employee_id = people.create("employee")["employee_id"]
    ok(hr_api.patch(f"{EMPLOYEES}/{employee_id}/update/", json_body={
        "employee_status": "Resigned", "employee_resigned_date": "2026-12-01"}), "Resign")
    _open(app, _details_path(org, employee_id))
    expect(app.page.get_by_text("Resigned", exact=True).first).to_be_visible()
    _open(app, _list_path(org))
    _search(app.page, employee_id)
    expect(app.page.locator("table:visible tbody tr").first).to_have_text(re.compile(r"No .* found", re.I))


@case("EMP-BF-005", "Deleting from the details page asks first; cancel keeps the employee, confirm removes it",
      submodule="Details screen", severity="Critical", endpoint="DELETE /api/employee/employee/<id>/delete/")
def test_delete_from_screen(signed_in_app, hr_api, org, people):
    app = signed_in_app
    employee_id = people.create("employee")["employee_id"]
    _open(app, _details_path(org, employee_id))
    page = app.page

    def exists():
        return hr_api.get(f"{EMPLOYEES}/{employee_id}/detail/").status_code == 200

    page.get_by_role("button", name="Actions").first.click()
    page.get_by_text(re.compile(r"^\s*Delete Employee\s*$")).last.click()
    dialog = page.locator(".modal.show, [role='dialog']").first
    expect(dialog).to_be_visible()
    dialog.get_by_role("button", name=re.compile("Cancel", re.I)).click()
    assert exists(), "Cancelling the dialog still deleted the employee."

    page.get_by_role("button", name="Actions").first.click()
    page.get_by_text(re.compile(r"^\s*Delete Employee\s*$")).last.click()
    with page.expect_response(lambda r: r.request.method == "DELETE" and f"/{employee_id}/delete/" in r.url) as sent:
        page.locator(".modal.show, [role='dialog']").first.get_by_role("button", name=re.compile(r"Delete", re.I)).click()
    assert sent.value.status in (200, 204), f"HTTP {sent.value.status} {sent.value.text()[:300]}"
    people.forget(employee_id)
    assert not exists(), "The employee is still there after the screen deleted it."


@case("EMP-BF-006", "Add Employee offers the next free ID, asks for every required step, and Cancel creates nothing",
      submodule="Add employee", endpoint="GET /api/employee/employee/auto-generate-id/")
def test_add_employee_wizard(signed_in_app, hr_api, org, factory):
    app = signed_in_app
    factory.release("employee_id_settings")
    settings = ENTITIES["employee_id_settings"]
    assert ok(hr_api.get(f"{settings.api}/fetch-all/", params={"company_id": org.company["id"]}), "Settings")["count"] == 0
    made = ok(hr_api.post(f"{settings.api}/create/", json_body={
        "company": org.company["id"], "id_length": 4, "starting_number": 1}), "ID settings")
    try:
        offered = ok(hr_api.get(f"{EMPLOYEES}/auto-generate-id/", params={
            "company_id": org.company["id"], "location_id": org.location["id"]}), "Next ID")
        next_id = next(v for v in offered.values() if isinstance(v, str))
        _open(app, f"/employees/add-employee?company={org.company['id']}")
        page, body = app.page, app.page.locator("body")
        _titled(page, "Add Employee")
        for label, option in (("Appointment Location", org.location["name"]), ("Working Location", org.location["name"]),
                              ("Department", org.department["name"]), ("Designation", org.designations["employee"]["title"])):
            select_dropdown_by_label(body, [label], option)
        expect(page.locator("input[name=employee_id]")).to_have_value(next_id)
        page.get_by_placeholder("Enter First Name").fill("SQAFlow")
        page.get_by_placeholder("Enter Last Name").fill("Wizard")
        for _ in range(2):  # hiring date, then joining date: the first empty date box each time
            page.get_by_text("dd-mm-yyyy").or_(page.get_by_placeholder("dd-mm-yyyy")).first.click()
            page.locator(".custom-calendar-popover .custom-calendar-day-btn", has_text=re.compile(r"^(10|15)$")).first.click()
        for name in ("employee_hiring_date", "employee_joining_date"):
            expect(page.locator(f"input[name={name}]")).not_to_have_value("")

        expect(_button(page, "Create Employee")).to_be_disabled()  # personal, contact, education... are still required
        _button(page, "Next Step").click()
        expect(page.get_by_text("Blood Group").first).to_be_visible()  # the Personal step
        assert hr_api.get(f"{EMPLOYEES}/{next_id}/detail/").status_code == 400, "Moving to the next step already saved the employee."

        _button(page, "Cancel").click()
        confirm = page.locator(".modal.show, [role='dialog']")
        if confirm.count():
            confirm.first.get_by_role("button", name=re.compile("Yes|Leave|Discard|Confirm|OK", re.I)).first.click()
        expect(page).to_have_url(re.compile(r"employee-list"))
        assert hr_api.get(f"{EMPLOYEES}/{next_id}/detail/").status_code == 400, "Cancel created the employee."
    finally:
        hr_api.delete(f"{settings.api}/{made['id']}/delete/")


@pytest.mark.security
@case("EMP-BF-007", "Each kind of account sees only what it may use on the employee screens", submodule="Screens by role",
      severity="Critical", endpoint="GET /employees/employee-list, /employees/<id>")
@pytest.mark.parametrize("role", ["readonly", "md", "employee"])
def test_screens_by_role(role, request, app, context, flow_config, org, people):
    person = request.getfixturevalue(role)
    subject = people.create("employee")["employee_id"]
    _sign_in_as(app, context, flow_config, person)
    page = app.page
    _open(app, _list_path(org))

    def shown():
        return sorted(t.strip() for t in page.locator("button:visible").all_inner_texts() if t.strip() and "Search pages" not in t)

    if role == "employee":
        expect(page.get_by_text(re.compile("access denied", re.I)).first).to_be_visible()
        expect(page.locator("table:visible")).to_have_count(0)
        _open(app, _details_path(org, subject))
        expect(page.get_by_text(re.compile("access denied", re.I)).first).to_be_visible()
        return
    expect(page.locator("table:visible tbody tr").first).to_be_visible()
    buttons = shown()
    # the MD may open audit history; the read-only user may not
    for forbidden in ("Add Employee", "Export Report", *(("Feature Audit History",) if role == "readonly" else ())):
        assert forbidden not in buttons, f"{role} is offered {forbidden!r} on the list: {buttons}"
    parity.observe(f"Employee list as {role}", app.key, "buttons", buttons)

    _open(app, _details_path(org, subject))
    expect(page.get_by_role("button", name="Switch Section")).to_be_visible()
    for forbidden in ("Edit Info", "Actions", "Add Info"):
        expect(page.get_by_role("button", name=forbidden)).to_have_count(0)


@case("EMP-BF-008", "A reporting line added on the Hierarchy screen is saved and listed", submodule="Hierarchy screen",
      severity="High", endpoint=f"POST {HIER}/create/")
def test_add_reporting_line_on_screen(signed_in_app, hr_api, org, people):
    app = signed_in_app
    staff, boss = people.create("employee"), people.create("manager")
    _open(app, f"/employees/employee-hierarchy?company_id={org.company['id']}")
    page = app.page
    _button(page, "Add Reporting Line").click()
    dialog = page.locator(".modal.show").first
    expect(dialog).to_be_visible()
    select_dropdown_by_label(dialog, ["Employee"], staff["employee_id"])
    select_dropdown_by_label(dialog, ["Reports To"], boss["employee_id"])
    with page.expect_response(lambda r: r.request.method == "POST" and f"{HIER}/create/" in r.url) as sent:
        dialog.get_by_role("button", name="Create").click()
    assert sent.value.status == 201, f"HTTP {sent.value.status} {sent.value.text()[:300]}"
    expect(page.locator(".modal.show")).to_have_count(0)

    lines = ok(hr_api.get(f"{HIER}/fetch-by-employee/", params={
        "employee_id": staff["employee_id"], "company_id": org.company["id"]}), "Lines")
    assert [(line["manager"], line["hierarchy_level"], line["is_active"]) for line in lines] == [(boss["employee_id"], 1, True)]
    page.get_by_role("tab", name="Reporting Lines").click() if page.get_by_role("tab", name="Reporting Lines").count() \
        else page.get_by_text("Reporting Lines", exact=True).first.click()
    expect(page.locator("body")).to_contain_text(staff["employee_id"])
    expect(page.locator("body")).to_contain_text("SQAFlow Manager")  # the list names the manager


def _open_bulk(page) -> object:
    page.get_by_role("button", name=re.compile("More Actions")).click()
    page.get_by_role("button", name=re.compile(r"^Bulk")).first.click()
    page.get_by_text("Bulk Upload", exact=True).click()
    dialog = page.locator(".modal.show, .offcanvas.show, [role=dialog]").filter(has_text="Bulk Upload Employees").first
    expect(dialog).to_be_visible()
    return dialog


@case("EMP-BF-009", "Bulk upload on the screen reports bad rows, imports the good ones when confirmed, and Discard imports nothing",
      submodule="Bulk upload screen", severity="High", endpoint=f"POST {BULK}/upload/excel/")
def test_bulk_upload_on_screen(signed_in_app, hr_api, org, tmp_path):
    app = signed_in_app
    keep, skipped, dropped = _ids(3)
    path = tmp_path / "employees.xlsx"
    path.write_bytes(employee_workbook(hr_api, BULK, org.company["id"], [_row(org, keep), _row(org, skipped, designation="Nope")]))
    discard = tmp_path / "discard.xlsx"
    discard.write_bytes(employee_workbook(hr_api, BULK, org.company["id"], [_row(org, dropped)]))
    page = app.page
    try:
        _open(app, _list_path(org))
        dialog = _open_bulk(page)
        dialog.locator("input[type=file]").first.set_input_files(str(discard))
        dialog.get_by_role("button", name=re.compile("Upload & Check")).click()
        expect(dialog.get_by_text(re.compile(r"1 of 1 rows? (is|are) valid|all .* valid", re.I)).first).to_be_visible(timeout=60000)
        dialog.get_by_role("button", name="Discard").click()
        assert hr_api.get(f"{EMPLOYEES}/{dropped}/detail/").status_code == 400, "Discard still imported the row."

        _open(app, _list_path(org))
        dialog = _open_bulk(page)
        dialog.locator("input[type=file]").first.set_input_files(str(path))
        dialog.get_by_role("button", name=re.compile("Upload & Check")).click()
        expect(dialog.get_by_text(re.compile(r"1 of 2 rows are valid", re.I))).to_be_visible(timeout=60000)
        expect(dialog).to_contain_text("Designation \"Nope\" not found")
        assert hr_api.get(f"{EMPLOYEES}/{keep}/detail/").status_code == 400, "Rows were imported before they were confirmed."
        dialog.get_by_role("button", name=re.compile(r"Import 1 valid row")).click()
        expect(dialog.get_by_role("button", name=re.compile(r"Import 1 valid row"))).to_have_count(0, timeout=120000)
        poll(lambda: hr_api.get(f"{EMPLOYEES}/{keep}/detail/").status_code == 200, timeout=60, what="the confirmed row to be imported")
        assert hr_api.get(f"{EMPLOYEES}/{keep}/detail/").status_code == 200, "The confirmed row was not imported."
        assert hr_api.get(f"{EMPLOYEES}/{skipped}/detail/").status_code == 400, "The bad row was imported."
    finally:
        _delete(hr_api, [keep, skipped, dropped])

"""
Business & Company screens on each targeted frontend.

Defects fail. UX opinions are advisories. Everything recorded with
`parity.observe` must match between the old and new frontends.
"""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from adapters.base import HOME_PATH
from core.contract_registry import CONTRACTS
from core.entities import ENTITIES, required_fields, tag
from core.parity import parity
from core.test_meta import flow_case
from core.ui_forms import FORMS
from core.ui_helpers import (
    click_modal_submit,
    fill_text_by_label,
    find_filter_card,
    find_modal_label,
    get_input_for_label,
    get_table_search_input,
    get_visible_table_headers,
    is_filter_card_collapsed,
    open_create_modal,
    select_dropdown_by_label,
    select_multiselect_by_label,
    switch_modal_tab_if_present,
)
from core.verdicts import advisories

from .known_defects import CREATE_ON_NEW, FORM_LENGTH  # noqa: E402

KEYS = list(ENTITIES)
KNOWN_DEFECTS = FORM_LENGTH
NAMED = [k for k, e in ENTITIES.items() if e.name_field]
FILLERS = {"text": fill_text_by_label, "select": select_dropdown_by_label, "multi": select_multiselect_by_label}


def _case(tc_id: str, title: str, severity: str = "High"):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module="Business & Company", submodule="Screens",
        severity=severity, description=title, expected=title,
        preconditions=("Frontend and HRM API are reachable.",),
        steps=("Open the screen for the entity in the test id and follow the title.",),
    )


GENERATED_CODE = {"company_location": "location_code", "company_department": "department_code",
                  "designation": "designation_code"}


def _id(value):
    return int(value["id"] if isinstance(value, dict) else value)


def _assert_links_saved(factory, key, stored) -> None:
    """The records picked in the dropdowns are the ones that were stored."""
    expected = {}
    if key in ("company_location", "company_department_type", "company_department", "designation"):
        expected["company"] = factory.company()["id"]
    if key == "company_department":
        expected["location"] = factory.offered_location()["id"]
        types = [_id(x) for x in stored.get("department_type") or []]
        assert factory.parent("company_department_type")["id"] in types, f"Department type not saved: {types}"
    if key == "company_relationship":
        expected["from_company"] = factory.company()["id"]
        expected["to_company"] = factory.other_company()["id"]
    for field, value in expected.items():
        assert _id(stored[field]) == value, f"Saved {field}={stored[field]!r}, picked {value}"


def _payload_keys(request) -> list:
    """Field names sent, for a JSON or a multipart form body."""
    if "multipart/form-data" in request.headers.get("content-type", ""):
        names = re.findall(rb'; name="([^"]+)"', request.post_data_buffer or b"")
        return sorted({name.decode() for name in names})
    return sorted(request.post_data_json or {})


def _is_create(contract):
    return lambda r: f"{contract.api_prefix}/create/" in r.url and r.request.method == "POST"


@pytest.mark.smoke
@_case("BC-BF-001", "List screen loads with its table and no errors", "Critical")
@pytest.mark.parametrize("key", KEYS)
def test_list_screen(signed_in_app, open_list, telemetry, key):
    app, contract = signed_in_app, CONTRACTS[key]
    open_list(key)

    server_errors = [r for r in telemetry.captured_responses if r["status"] >= 500]
    assert not telemetry.page_errors, f"Uncaught errors: {telemetry.page_errors}"
    assert not server_errors, f"Server errors: {server_errors}"
    parity.observe(contract.name, app.key, "columns", get_visible_table_headers(app.page))

    if contract.has_filter_panel and find_filter_card(app.page).count():
        collapsed = is_filter_card_collapsed(app.page)
        parity.observe(contract.name, app.key, "filters collapsed by default", collapsed)
        if not collapsed:
            advisories.add("UX-FILTERS-OPEN", f"{contract.name}: filters are expanded by default.", app.key)
    reset = app.page.get_by_role("button", name="Reset", exact=True)
    visible = reset.count() > 0 and reset.first.is_visible()
    parity.observe(contract.name, app.key, "Reset shown with no filter", visible)
    if visible:
        advisories.add("UX-RESET-VISIBLE", f"{contract.name}: Reset is shown with no filter selected.", app.key)


@_case("BC-BF-002", "A record created through the API is found by the screen's search")
@pytest.mark.parametrize("key", NAMED)
def test_record_is_searchable(signed_in_app, open_list, factory, key):
    app, contract, entity = signed_in_app, CONTRACTS[key], ENTITIES[key]
    name = factory.create(key)[entity.name_field]
    open_list(key)

    search = get_table_search_input(app.page)
    with app.page.expect_response(lambda r: f"{contract.api_prefix}/fetch-all/" in r.url and "search=" in r.url) as info:
        search.fill(name)
    assert info.value.status == 200, f"Search returned HTTP {info.value.status}"
    expect(app.page.locator("table:visible tbody tr").filter(has_text=name).first).to_be_visible()


@_case("BC-BF-003", "Create form marks every field the backend requires")
@pytest.mark.parametrize("key", KEYS)
def test_create_form_required_fields(request, signed_in_app, open_list, hr_api, key):
    if key in KNOWN_DEFECTS:
        request.applymarker(pytest.mark.xfail(strict=True, reason=KNOWN_DEFECTS[key]))
    app, contract = signed_in_app, CONTRACTS[key]
    backend_required = set(required_fields(hr_api, ENTITIES[key]))
    open_list(key)
    modal = open_create_modal(app.page, contract)

    title = modal.locator(".modal-title").first.inner_text()
    assert contract.create_modal_title.lower() in title.lower(), f"Unexpected form title {title!r}."

    specs = {f.api_field: f for f in contract.fields}
    unknown = backend_required - set(specs)
    assert not unknown, f"Backend requires fields the test does not know about: {sorted(unknown)}"

    unmarked, extra, too_long, absent, marks = [], [], [], [], {}
    for field, spec in specs.items():
        switch_modal_tab_if_present(modal, spec.tab_name)
        label = find_modal_label(modal, spec.ui_labels)
        if label is None:
            if field in backend_required:
                unmarked.append(f"{field} (no field on the form)")
            else:
                absent.append(field)
            marks[field] = "absent"
            continue
        if label.evaluate("el => el.tagName") != "LABEL":
            advisories.add("A11Y-NO-LABEL", f"{contract.name}: `{field}` caption is not a <label>.", app.key)
        if spec.max_length_backend and spec.field_type in ("text", "textarea"):
            control = get_input_for_label(modal, label)
            limit = control.get_attribute("maxlength") if control is not None else None
            if limit and int(limit) > spec.max_length_backend:
                too_long.append(f"{field}: form allows {limit}, backend {spec.max_length_backend}")
        starred = "*" in label.inner_text()
        marks[field] = "required" if starred else "optional"
        if field in backend_required and not starred:
            unmarked.append(field)
        if starred and field not in backend_required:
            extra.append(field)

    parity.observe(contract.name, app.key, "create form fields", marks)
    if extra:
        advisories.add("UX-STRICTER-THAN-API", f"{contract.name}: required in the UI only: {', '.join(extra)}.", app.key)
    assert not unmarked, f"Backend requires these, but the form does not mark them: {unmarked}"
    assert not absent, f"Fields missing from the form: {absent}"
    assert not too_long, f"The form accepts more characters than the backend stores: {too_long}"


@_case("BC-BF-004", "Submitting an empty create form sends nothing")
@pytest.mark.parametrize("key", [k for k in KEYS if not CONTRACTS[k].prefills_valid_defaults])
def test_empty_form_is_blocked(signed_in_app, open_list, telemetry, key):
    app, contract = signed_in_app, CONTRACTS[key]
    open_list(key)
    modal = open_create_modal(app.page, contract)
    submit = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last
    if submit.is_disabled():
        parity.observe(contract.name, app.key, "empty submit", "button disabled")
        return
    click_modal_submit(modal, contract)
    # Client validation renders synchronously; wait for its message, not for a delay.
    expect(modal.locator(".invalid-feedback:visible, .text-danger:visible, .is-invalid:visible").first).to_be_visible()
    sent = [r for r in telemetry.captured_responses if f"{contract.api_prefix}/create/" in r["url"]]
    assert not sent, "Empty form was sent to the backend."
    parity.observe(contract.name, app.key, "empty submit", "blocked with messages")


@pytest.mark.smoke
@_case("BC-BF-005", "Creating through the screen stores the record", "Critical")
@pytest.mark.parametrize("key", KEYS)
def test_create_through_screen(signed_in_app, open_list, factory, key, request):
    if signed_in_app.key != "old" and key in CREATE_ON_NEW:
        # not strict: "target" may be either frontend
        request.applymarker(pytest.mark.xfail(strict=False, reason=CREATE_ON_NEW[key]))
    app, contract, entity = signed_in_app, CONTRACTS[key], ENTITIES[key]
    factory.release(key)
    steps = FORMS[key](factory, tag())  # prerequisites are created before the screen loads
    open_list(key)
    modal = open_create_modal(app.page, contract)
    for kind, labels, value, tab in steps:
        FILLERS[kind](modal, labels, value, tab_name=tab)

    with app.page.expect_response(_is_create(contract)) as info:
        click_modal_submit(modal, contract)
    response = info.value
    assert response.status in contract.create_status_codes, f"HTTP {response.status}: {response.text()[:300]}"
    body = response.json()
    factory.track(key, body["id"])

    expect(app.page.locator(".modal.show")).to_have_count(0)
    detail_url = f"{entity.api}/{body['id']}/{entity.detail}/" if entity.detail else None
    stored = factory.api.get(detail_url).json() if detail_url else factory.find(entity, body["id"])
    assert stored, "Record is not in the backend after the screen reported success."
    for kind, _, value, _tab in steps:
        if kind == "text" and entity.name_field and value.startswith("SQAFlow_"):
            assert stored[entity.name_field] == value, f"Saved {stored[entity.name_field]!r}, typed {value!r}"
    _assert_links_saved(factory, key, stored)
    if key in GENERATED_CODE:
        assert body.get(GENERATED_CODE[key]), f"No {GENERATED_CODE[key]} was generated."
    parity.observe(contract.name, app.key, "create payload keys", _payload_keys(response.request))


@pytest.mark.smoke
@_case("BC-BF-006", "Every screen is reachable through the menu")
@pytest.mark.parametrize("key", KEYS)
def test_menu_navigation(signed_in_app, key):
    app, contract = signed_in_app, CONTRACTS[key]
    if app.key == "target":
        pytest.skip("Run with --fe old|new: menu layout differs between the frontends.")
    app.open(HOME_PATH)
    app.open_from_menu("Business & Company", contract.route)
    # The company filter may already have added `?company=<id>`.
    expect(app.page).to_have_url(re.compile(re.escape(app.url(contract.route)) + r"(\?.*)?$"))
    expect(app.page.locator("table:visible").first).to_be_visible(timeout=15000)

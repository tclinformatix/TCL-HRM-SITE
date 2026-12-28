"""Editing and deleting a record through the screen, as HR does it."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from core.contract_registry import CONTRACTS
from core.entities import ENTITIES
from core.parity import parity
from core.test_meta import flow_case
from core.ui_helpers import fill_text_by_label
from core.waits import wait_for_idle_ui

# Screens that have a details page with an Actions menu, and the label of the field the edit test changes.
EDITABLE = {
    "designation": ("Description",),
    "company_department": ("Description",),
    "company_location": ("Short Name",),
}
ANY_MENU = "body > div[style*='position: fixed'] [role='button']:visible, .dropdown-menu.show .dropdown-item:visible"


def _case(tc_id: str, title: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module="Business & Company", submodule="Edit and delete",
        severity="Critical", description=title, expected=title,
        preconditions=("HR can edit and delete Business & Company records.",),
        steps=("Open the record's details page.", "Use its Actions menu."),
    )


def _open_details(app, factory, key, record):
    app.open(f"{CONTRACTS[key].route}/{record['id']}?company={factory.company()['id']}")
    wait_for_idle_ui(app.page)


def _menu(app, label: str):
    app.page.get_by_role("button", name="Actions", exact=True).click()
    entry = app.page.locator(ANY_MENU).filter(has_text=re.compile(rf"^\s*{label}( Record)?\s*$"))
    expect(entry.first).to_be_visible()
    return entry.first


@_case("BC-BF-020", "Editing through the screen saves the change")
@pytest.mark.parametrize("key", EDITABLE)
def test_edit_through_screen(signed_in_app, factory, key):
    app, entity = signed_in_app, ENTITIES[key]
    record = factory.create(key)
    field, _ = entity.update
    new_value = "EDITED" if field == "short_name" else "edited through the screen"

    _open_details(app, factory, key, record)
    _menu(app, "Edit").click()
    modal = app.page.locator(".modal.show").first
    expect(modal).to_be_visible()
    wait_for_idle_ui(app.page)
    fill_text_by_label(modal, EDITABLE[key], new_value)
    with app.page.expect_response(lambda r: r.request.method in ("PATCH", "PUT") and f"/{record['id']}/update/" in r.url) as done:
        modal.get_by_role("button", name=re.compile("Save|Update", re.I)).last.click()
    assert done.value.status == 200, f"HTTP {done.value.status} {done.value.text()[:300]}"
    expect(app.page.locator(".modal.show")).to_have_count(0)

    stored = factory.api.get(f"{entity.api}/{record['id']}/{entity.detail}/").json()
    assert str(stored[field]) == new_value, f"{field} is {stored[field]!r} after the screen said it saved."
    parity.observe(CONTRACTS[key].name, app.key, "edit request fields", sorted((done.value.request.post_data_json or {})))


@_case("BC-BF-021", "Deleting through the screen asks first, then removes the record")
@pytest.mark.parametrize("key", EDITABLE)
def test_delete_through_screen(signed_in_app, factory, key):
    app, entity = signed_in_app, ENTITIES[key]
    record = factory.create(key)
    _open_details(app, factory, key, record)

    _menu(app, "Delete").click()
    dialog = app.page.locator(".modal.show, [role='dialog']").first
    expect(dialog).to_be_visible()
    expect(dialog).to_contain_text(re.compile("cannot be undone|permanently", re.I))
    dialog.get_by_role("button", name="Cancel").click()
    assert factory.find(entity, record["id"]) is not None, "Cancelling the dialog still deleted the record."

    _menu(app, "Delete").click()
    with app.page.expect_response(lambda r: r.request.method == "DELETE" and f"/{record['id']}/delete/" in r.url) as done:
        app.page.locator(".modal.show, [role='dialog']").first.get_by_role("button", name="Delete", exact=True).click()
    assert done.value.status in (200, 204), f"HTTP {done.value.status} {done.value.text()[:300]}"
    factory.forget(key, record["id"])
    assert factory.find(entity, record["id"]) is None, "The record is still listed after the screen deleted it."
    gone = factory.api.get(f"{entity.api}/{record['id']}/{entity.detail}/").status_code
    assert gone in (400, 404), f"The details of a deleted record answer HTTP {gone}."

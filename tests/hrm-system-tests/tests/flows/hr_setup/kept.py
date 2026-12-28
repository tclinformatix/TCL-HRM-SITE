"""The "create it once, keep it, edit it next time" step that most setup screens share."""

from __future__ import annotations

import re
from typing import Any, Callable, Dict, Optional

from playwright.sync_api import Locator, expect

from .desk import Desk, find

SAVE_EDIT = re.compile(r"^\s*(Update|Save)")


def keep(desk: Desk, *, route: str, heading: str, api: str, name: str, name_field: str, opener: str, create: str,
         fields: Optional[Dict[str, str]] = None, extra: Optional[Callable[[Locator], None]] = None) -> Dict[str, Any]:
    """Make sure the record called ``name`` exists with these values, through the screen.

    ``api`` is the resource path, e.g. "/api/service_payroll/salary-grades"; its list is ``fetch-all/``.
    Missing: HR fills the create form. Present: HR opens it, the form must show the stored values,
    and HR saves it again. ``extra`` fills what is not a plain text field, on create only.
    """
    fields = fields or {}
    resource = api.rsplit("/", 1)[-1]

    def stored():
        return find(desk.api, f"{api}/fetch-all/", lambda r: name in r.values(), company_id=desk.company_id)

    desk.open(route, heading)
    if stored() is None:
        form = desk.form(opener)
        desk.fill(form, name_field, name)
        for label, value in fields.items():
            desk.fill(form, label, value)
        if extra:
            extra(form)
        desk.save(form, create, resource)
    else:
        form = desk.edit(name)
        assert desk.value(form, name_field) == name
        for label, value in fields.items():
            shown = desk.value(form, label)
            assert float(shown) == float(value), f"{label} shows {shown!r}, expected {value!r}"
        desk.save(form, SAVE_EDIT, resource)
    record = stored()
    assert record is not None, f"{name} is not stored."
    desk.open(route, heading)
    desk.search(name, resource)
    expect(desk.row(name)).to_be_visible()
    return record


def record_rules(desk: Desk, route: str, heading: str, url_part: str) -> None:
    """Record a module's rules for the company. "Save Changes" stays off until something changes,
    so HR flips the first switch, saves, flips it back and saves again: the values end as they were."""
    desk.open(route, heading)
    switch = desk.page.locator(".page-content input[type=checkbox], main input[type=checkbox]").first
    expect(switch).to_be_enabled()
    was = switch.is_checked()
    for on in (not was, was):
        switch.click()
        expect(switch).to_be_checked(checked=on)
        desk.save(desk.page.locator("body"), "Save Changes", url_part)
    desk.open(route, heading)
    expect(switch).to_be_checked(checked=was)

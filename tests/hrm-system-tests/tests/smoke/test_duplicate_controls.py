"""
The same control twice on one screen, on every HRM page and tab: read-only, every save is blocked.

    python -m pytest tests/smoke/test_duplicate_controls.py

Example: Payroll Settings asks for "Company" at the top and again inside Filters. These are design
improvements. Each page's filters are opened and each tab is visited. Set FLOW_SHOTS to a folder to keep a
picture of every finding; findings are also added to FLOW_SHOTS/duplicates.jsonl.
"""

from __future__ import annotations

import json
import os

import pytest
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from core.test_meta import flow_case
from core.waits import track_api_calls, wait_for_idle_ui

from .test_all_pages import hr_browser, hrm_pages  # noqa: F401  (hr_browser is a fixture)

pytestmark = [pytest.mark.pages, pytest.mark.readonly]

PAGES = [p.values[0] for p in hrm_pages()]
TABS = ".page-content [role=tab]:visible, .page-content .nav-tabs .nav-link:visible"

# Field labels shown more than once, and button texts shown twice in one card, outside the menu, tables, pop-ups and paging.
FIND = r"""
() => {
  const root = document.querySelector('.page-content') || document.body;
  const skip = 'table, .modal, .offcanvas, .dropdown-menu, .pagination, nav, header, .main-nav, .app-sidebar';
  const shown = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && !el.closest(skip); };
  const clean = (t) => (t || '').replace(/\*/g, '').replace(/Selected:\s*\d+/i, '').replace(/\s+/g, ' ').trim();
  // Buttons repeat rightly from card to card (one Export per chart), so they are compared within a card.
  const cards = [];
  const cardOf = (el) => { const card = el.closest('.card'); if (!cards.includes(card)) cards.push(card); return cards.indexOf(card); };
  const collect = (selector, value, group = () => '') => {
    const found = {};
    for (const el of root.querySelectorAll(selector)) {
      if (!shown(el)) continue;
      const name = clean(el.innerText);
      if (name && name.length < 60 && !/^\d+$/.test(name)) (found[`${group(el)}|${name.toLowerCase()}`] ||= []).push({ name, value: value(el) });
    }
    return Object.values(found).filter((list) => list.length > 1);
  };
  // What the control shows: the text beside its label, or the text typed in it.
  const chosen = (label) => {
    const box = label.parentElement;
    if (!box) return '';
    const input = box.querySelector('input:not([type=hidden]):not([role=combobox]), select, textarea');
    if (input && input.value) return clean(input.value);
    return clean(box.innerText.replace(label.innerText, '')).slice(0, 60);
  };
  return {
    fields: collect('label, .form-label', chosen).map((l) => ({ name: l[0].name, times: l.length, values: l.map((x) => x.value) })),
    buttons: collect('button, a.btn', () => '', cardOf).map((l) => ({ name: l[0].name, times: l.length })),
  };
}
"""


def _open_filters(page) -> None:
    headers = page.locator(".page-content .card-header:visible").filter(has_text="Filters")
    for index in range(headers.count()):
        header = headers.nth(index)
        card = header.locator("xpath=ancestor::*[contains(concat(' ', @class, ' '), ' card ')][1]")
        if not card.locator("label:visible").count():
            try:
                header.click(timeout=3000)
                page.wait_for_timeout(500)
            except PlaywrightTimeout:
                pass


def _look(page, where: str, found: list) -> None:
    _open_filters(page)
    result = page.evaluate(FIND)
    said = [f"'{f['name']}' field {f['times']} times ({' / '.join(v or 'empty' for v in f['values'])})" for f in result["fields"]]
    said += [f"'{b['name']}' button {b['times']} times" for b in result["buttons"]]
    if not said:
        return
    found.append(f"{where}: {'; '.join(said)}")
    folder = os.getenv("FLOW_SHOTS")
    if folder:
        name = where.replace("/", "_").replace(" ", "_").replace(",", "").replace("&", "and")
        page.screenshot(path=f"{folder}/{name}.png", full_page=True)
        with open(f"{folder}/duplicates.jsonl", "a", encoding="utf-8") as out:
            out.write(json.dumps({"where": where, **result}, ensure_ascii=False) + "\n")


@flow_case(tc_id="UI-004", title="No field or button is on the screen twice", layer="F", module="Smoke",
           submodule="Duplicate controls", severity="Low", description="Each control appears once per screen",
           expected="Each control appears once per screen")
@pytest.mark.parametrize("path", PAGES)
def test_each_control_appears_once(hr_browser, frontend, path):  # noqa: F811
    page = hr_browser.new_page()
    track_api_calls(page)
    found: list = []
    try:
        page.goto(f"{frontend.url}/{path}", wait_until="domcontentloaded")
        wait_for_idle_ui(page)
        if not page.url.split("?")[0].endswith(path):
            pytest.skip(f"Opens another page: {page.url}")
        names = [" ".join(t.split()) for t in page.locator(TABS).all_inner_texts()]
        if not names:
            _look(page, path, found)
        for index, name in enumerate(names):
            try:
                page.locator(TABS).nth(index).click(timeout=4000)
            except PlaywrightTimeout:
                continue
            wait_for_idle_ui(page)
            _look(page, f"{path}, {name} tab", found)
    finally:
        page.close()
    assert not found, " | ".join(found)

"""
How forms look on the money screens (payroll, loan, salary): read-only, every save is blocked.

    python -m pytest tests/smoke/test_form_layout.py

Each page is opened and every button that opens a modal is pressed. Checked:
  - fields on one line have their boxes on one line, at one height;
  - no field label or sentence is shown twice;
  - two modals that ask for mostly the same fields are the same width. Modals that ask for different
    things may differ.
"""

from __future__ import annotations

import os
import re
from itertools import combinations
from pathlib import Path

import pytest
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from core.test_meta import flow_case
from core.waits import track_api_calls, wait_for_idle_ui

from .test_all_pages import hr_browser, hrm_pages  # noqa: F401  (hr_browser is a fixture)

pytestmark = pytest.mark.pages

SHARED = Path(__file__).resolve().parents[3] / "hrm-shared/layout/field_alignment.js"
MEASURE = "() => { const module = {}; " + SHARED.read_text(encoding="utf-8") + "; return module.exports(); }"
OPENS = re.compile(r"^\s*\+?\s*(Create|Add|New|Apply|Request|Generate|Record|Receive|Disburse|Pay|Hold|Export)\b")
SAME_FIELDS = 0.6  # share of labels two modals need before they are expected to look alike
PAGES = [p.values[0] for p in hrm_pages() if p.values[0].split("/")[0] in ("payroll", "loan", "salary")]
SEEN: dict = {}


def _forms(browser_context, frontend, path) -> list:
    """The page's own layout and that of each modal it opens; measured once per page."""
    if path in SEEN:
        return SEEN[path]
    page = browser_context.new_page()
    track_api_calls(page)
    found = []
    try:
        page.goto(f"{frontend.url}/{path}", wait_until="domcontentloaded")
        wait_for_idle_ui(page)
        found.append({**page.evaluate(MEASURE), "where": path})
        if os.getenv("FLOW_SHOTS"):
            page.screenshot(path=f"{os.getenv('FLOW_SHOTS')}/{path.replace('/', '_')}.png", full_page=True)
        buttons = page.get_by_role("button", name=OPENS).locator("visible=true")
        for index in range(min(buttons.count(), 6)):
            button = buttons.nth(index)
            try:
                if not button.is_enabled():
                    continue
                button.click(timeout=4000)  # a covered or moving button is left out, not failed
                page.locator(".modal.show").last.wait_for(timeout=4000)
            except PlaywrightTimeout:
                if not page.url.split("?")[0].endswith(path):  # the button led to another page
                    break
                continue
            wait_for_idle_ui(page)
            form = page.evaluate(MEASURE)
            if os.getenv("FLOW_SHOTS"):
                page.screenshot(path=f"{os.getenv('FLOW_SHOTS')}/{path.replace('/', '_')}_{index}.png")
            found.append({**form, "where": f"{path}, {form['title'] or 'modal'}"})
            page.goto(f"{frontend.url}/{path}", wait_until="domcontentloaded")  # the surest way to close it
            wait_for_idle_ui(page)
    finally:
        page.close()
    SEEN[path] = found
    return found


def _case(tc_id: str, title: str):
    return flow_case(tc_id=tc_id, title=title, layer="F", module="Smoke", submodule="Form layout", severity="Low",
                     description=title, expected=title)


@_case("UI-001", "Fields on one line are lined up")
@pytest.mark.parametrize("path", PAGES)
def test_fields_line_up(hr_browser, frontend, path):  # noqa: F811
    wrong = [f"{f['where']}: {m}" for f in _forms(hr_browser, frontend, path) for m in f["misaligned"]]
    assert not wrong, "; ".join(wrong)


@_case("UI-002", "No field or sentence is shown twice")
@pytest.mark.parametrize("path", PAGES)
def test_nothing_is_repeated(hr_browser, frontend, path):  # noqa: F811
    wrong = [f"{f['where']}: {m}" for f in _forms(hr_browser, frontend, path) for m in f["repeated"]]
    assert not wrong, "; ".join(wrong)


@_case("UI-003", "Modals that ask for mostly the same fields are the same width")
def test_similar_modals_are_the_same_width(hr_browser, frontend):  # noqa: F811
    modals = [f for path in PAGES for f in _forms(hr_browser, frontend, path) if f["width"] and f["labels"]]
    wrong = []
    for one, two in combinations(modals, 2):
        a, b = set(one["labels"]), set(two["labels"])
        if len(a & b) / len(a | b) >= SAME_FIELDS and abs(one["width"] - two["width"]) > 10:
            wrong.append(f"{one['where']} is {one['width']}px but {two['where']} is {two['width']}px")
    assert not wrong, "; ".join(wrong)

"""List screen behaviour that needs more than a few rows: paging and narrowing by search."""

from __future__ import annotations

import re
from urllib.parse import quote_plus

from playwright.sync_api import expect

from core.contract_registry import CONTRACTS
from core.entities import ENTITIES, PREFIX, tag
from core.parity import parity
from core.people import ok
from core.test_meta import flow_case
from core.waits import wait_for_idle_ui

PAGE_SIZE = 20  # fixed by the screen
EXTRA = 2


def _search(page, box, text: str) -> None:
    """Type in the search box and wait for the list that answers it."""
    with page.expect_response(lambda r: "fetch-all" in r.url and f"search={quote_plus(text)}" in r.url):
        box.fill(text)


def _case(tc_id: str, title: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module="Business & Company", submodule="List screen",
        severity="High", description=title, expected=title,
        preconditions=("HR can create designations in the test company.",), steps=("Open the Designation list.",),
    )


@_case("BC-BF-022", "The list pages after 20 rows and search narrows it, down to an empty list")
def test_paging_and_search(signed_in_app, hr_api, org):
    app, entity, contract = signed_in_app, ENTITIES["designation"], CONTRACTS["designation"]
    stamp, made = tag(), []
    try:
        for number in range(PAGE_SIZE + EXTRA):
            made.append(ok(hr_api.post(f"{entity.api}/create/", json_body={
                "company": org.company["id"], "title": f"{PREFIX}Row {stamp} {number:02d}", "designation_weight": 1}),
                "Create a designation")["id"])

        app.open(f"{contract.route}?company={org.company['id']}")
        wait_for_idle_ui(app.page)
        search = app.page.get_by_placeholder(re.compile("search(?! by pages)", re.I)).first
        rows = app.page.locator("table:visible tbody tr")
        pager = app.page.locator(".pagination")

        _search(app.page, search, f"Row {stamp}")
        expect(rows).to_have_count(PAGE_SIZE)
        expect(pager.locator(".page-link").filter(has_text=re.compile(r"^2")).first).to_be_visible()
        first_page = rows.all_inner_texts()

        with app.page.expect_response(lambda r: "fetch-all" in r.url and "page=2" in r.url) as second:
            pager.locator(".page-link").filter(has_text="Next").first.click()
        assert second.value.status == 200
        expect(rows).to_have_count(EXTRA)
        assert not set(first_page) & set(rows.all_inner_texts()), "A row appears on both pages."

        _search(app.page, search, f"Row {stamp} 07")
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text(f"Row {stamp} 07")

        _search(app.page, search, f"{PREFIX}nothing-{stamp}")
        expect(rows.first).to_have_text(re.compile(r"No .* found", re.I))  # one placeholder row, no data rows
        expect(rows).to_have_count(1)
        parity.observe(contract.name, app.key, "page size", PAGE_SIZE)
    finally:
        for record_id in made:
            hr_api.delete(f"{entity.api}/{record_id}/delete/")

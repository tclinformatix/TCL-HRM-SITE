"""Business & Company: what each list screen shows, and what a row lets the user do."""

from __future__ import annotations

import re

import pytest
from playwright.sync_api import expect

from adapters.base import HOME_PATH
from core.contract_registry import CONTRACTS
from core.entities import ENTITIES
from core.session import sign_in_context
from core.test_meta import flow_case
from core.ui_helpers import (
    assert_clickable_code_or_name_column,
    assert_filters_expand_with_controls,
    assert_page_heading,
    assert_row_click_opens_details,
    assert_search_works_with_api,
    assert_table_card_title,
    assert_table_columns,
    extract_ui_record_count,
    inspect_first_row_actions_and_rbac,
)

from .known_defects import ROW_DETAILS  # noqa: E402

KEYS = list(ENTITIES)
KNOWN_DEFECTS = ROW_DETAILS
# Companies cannot be deleted, and settings are one per company: use the rows already there.
NO_SEED = {"company", "employee_id_settings"}


def _case(tc_id: str, title: str, severity: str = "High"):
    return flow_case(
        tc_id=tc_id, title=title, layer="BF", module="Business & Company", submodule="Screens",
        severity=severity, description=title, expected=title,
        preconditions=("The account can view the screen.",),
        steps=("Open the screen named in the test id and check what the title says.",),
    )


def _seed(factory, key: str) -> None:
    if key not in NO_SEED:
        factory.create(key)  # so the table is never empty


@_case("BC-BF-007", "Screen shows its heading, table title, columns, count and a working search")
@pytest.mark.parametrize("key", KEYS)
def test_screen_content(signed_in_app, open_list, telemetry, hr_api, factory, key):
    page, contract, entity = signed_in_app.page, CONTRACTS[key], ENTITIES[key]
    _seed(factory, key)
    open_list(key)

    assert_page_heading(page, contract)
    assert_table_card_title(page, contract)
    assert_table_columns(page, contract)
    assert_clickable_code_or_name_column(page, contract, old_frontend=signed_in_app.key == "old")

    shown = extract_ui_record_count(page)
    if shown is not None and not entity.company_scoped:
        resp = hr_api.get(f"{entity.api}/fetch-all/", params={"page": 1, "page_size": 20})
        assert shown == resp.json()["count"], f"Screen shows {shown} records, the API reports {resp.json()['count']}."

    assert_search_works_with_api(page, contract, "a")
    assert not telemetry.page_errors, telemetry.page_errors


@_case("BC-BF-008", "Filter section opens and offers controls", "Medium")
@pytest.mark.parametrize("key", [k for k in KEYS if CONTRACTS[k].has_filter_panel])
def test_filters_open(signed_in_app, open_list, key):
    open_list(key)
    assert_filters_expand_with_controls(signed_in_app.page, CONTRACTS[key])


@pytest.mark.security
@_case("BC-BF-009", "Row actions respect permissions and a row click opens the details")
@pytest.mark.parametrize("key", KEYS)
def test_row_actions_and_details(request, signed_in_app, open_list, hr_api, factory, key):
    if key in KNOWN_DEFECTS:
        request.applymarker(pytest.mark.xfail(strict=True, reason=KNOWN_DEFECTS[key]))
    app, contract = signed_in_app, CONTRACTS[key]
    _seed(factory, key)
    hr_api.fetch_feature_permissions()
    open_list(key)
    expect(app.page.locator("table:visible tbody tr").first).to_be_visible()

    inspect_first_row_actions_and_rbac(app.page, contract, hr_api)
    assert_row_click_opens_details(app.page, contract, app.profile.url, old_frontend=app.key == "old")


@pytest.mark.security
@_case("BC-BF-010", "The menu entry is shown only to users who may view the module")
def test_menu_matches_permissions(signed_in_app, hr_api):
    hr_api.fetch_feature_permissions()
    features = ("industry", "company", "company-location", "company-department", "designation")
    allowed = any(hr_api.has_permission(feature, "view") for feature in features)

    signed_in_app.open(HOME_PATH)
    entry = signed_in_app.page.get_by_text("Business & Company", exact=True).first
    if allowed:
        expect(entry).to_be_visible()
    else:
        expect(entry).to_be_hidden()


@pytest.mark.security
@_case("BC-BF-011", "A read-only user gets no Create button", "Critical")
def test_read_only_user_cannot_create(app, context, open_list_as, flow_config, readonly):
    sign_in_context(context, flow_config.backend_url, app.profile.url, readonly.employee_id, readonly.password)
    open_list_as(app, "industry")
    expect(app.page.get_by_role("button", name=re.compile("Create Industry", re.I))).to_have_count(0)

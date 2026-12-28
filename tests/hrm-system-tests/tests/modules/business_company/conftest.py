"""Shared by the Business & Company screen tests."""

from __future__ import annotations

import pytest
from playwright.sync_api import expect

from core.contract_registry import CONTRACTS
from core.waits import wait_for_idle_ui


@pytest.fixture
def open_list(signed_in_app):
    """Open an entity's list screen and wait until its table is ready."""

    return lambda key: _open(signed_in_app, key)


@pytest.fixture
def open_list_as():
    """The same, for a test that signs in by itself."""
    return _open


def _open(app, key: str) -> None:
    app.open(CONTRACTS[key].route)
    expect(app.page.locator("table:visible").first).to_be_visible(timeout=15000)
    wait_for_idle_ui(app.page)

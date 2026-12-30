"""
Pages that are still in the menu but do not work. These fail until the page is fixed or removed.

    python -m pytest tests/smoke/test_unfinished_pages.py

Read-only. The full page sweep (test_all_pages.py) lists the same two as expected failures, so it stays green.
"""

from __future__ import annotations

import pytest

from core.config import backup_account
from core.test_meta import flow_case

from .test_all_pages import KNOWN_DEFECTS, _check_page, backup_browser, hr_browser  # noqa: F401  (fixtures)

pytestmark = pytest.mark.pages


@flow_case(tc_id="PAGE-002", title="Unfinished pages work", layer="BF", module="Smoke", submodule="Pages",
           severity="High", description="A page whose backend was removed is opened as HR.",
           expected="The page opens with no failed request.")
@pytest.mark.parametrize("path", sorted(KNOWN_DEFECTS))
def test_unfinished_page_works(hr_browser, frontend, path, request):  # noqa: F811
    opened = _check_page(hr_browser, frontend, path) or (
        backup_account()[0] and _check_page(request.getfixturevalue("backup_browser"), frontend, path))
    assert opened, "No account in .env has permission for this page."

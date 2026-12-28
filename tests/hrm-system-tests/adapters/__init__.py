"""Per-frontend page objects: one explicit path per frontend, no fallbacks."""

from __future__ import annotations

from playwright.sync_api import Page

from core.profiles import FrontendProfile

from .base import FrontendApp
from .new_fe import NewFrontendApp
from .old_fe import OldFrontendApp

_ADAPTERS = {"old": OldFrontendApp, "new": NewFrontendApp, "target": FrontendApp}


def adapter_for(profile: FrontendProfile, page: Page) -> FrontendApp:
    return _ADAPTERS[profile.key](page, profile)

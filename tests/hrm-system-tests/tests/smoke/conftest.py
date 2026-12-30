"""Fixtures shared by the checks that run on a deployed system."""

from __future__ import annotations

import pytest


def block_saves(context) -> None:
    """Stops anything a screen would save. Reads, sign-in and the permission question (a POST that
    saves nothing; without it a screen cannot tell what to show) and the PDF preview (a POST that only
    reads a report) go through."""

    def guard(route, request):
        if request.method in ("GET", "HEAD", "OPTIONS") or "/api/auth/" in request.url \
                or "/permission-check/" in request.url or request.url.endswith("/api/pdf-preview"):
            route.fallback()
        else:
            route.abort()

    context.route(lambda url: "/api/" in url, guard)


@pytest.fixture
def no_writes(context) -> None:
    block_saves(context)

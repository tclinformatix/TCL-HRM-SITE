"""Rules every flow shares."""

from __future__ import annotations

import pytest


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    report = outcome.get_result()
    expected_failure = hasattr(report, "wasxfail") and report.skipped
    # a skipped first step (no ERP, no account) leaves nothing for the later steps to work on
    never_started = report.skipped and item.name.startswith("test_01")
    # later steps can go on: the step is marked `nonblocking`, or it made the record through the API
    harmless = item.get_closest_marker("nonblocking") or getattr(item.cls, "_recovered", None) == item.name
    if item.cls is not None and not harmless and (report.failed or expected_failure or never_started):
        item.cls._broken_step = item.name


def pytest_runtest_setup(item):
    """A flow is one class, one step per method: after a failed step, or a skipped
    first step, only sign-out still runs."""
    broken = getattr(item.cls, "_broken_step", None) if item.cls is not None else None
    if broken and not item.name.startswith("test_99"):
        pytest.skip(f"Skipped because the earlier step {broken} of this flow did not pass.")

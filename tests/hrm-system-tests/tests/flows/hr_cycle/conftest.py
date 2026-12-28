"""
The HR cycles: flows that cross modules. Same rules as the self-service flows (one step per method,
a failed step skips the rest of its flow), whose helpers and signatories are reused here.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest

from ..self_service.conftest import (  # noqa: F401  (fixtures)
    layer1,
    layer2,
    layer3,
    screens,
)


@pytest.fixture(scope="class")
def hr(hr_api, credentials):
    """The HR account, as a person who can be signed in on the screen."""
    return SimpleNamespace(employee_id=credentials[0], password=credentials[1], api=hr_api)

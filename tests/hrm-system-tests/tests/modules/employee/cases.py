"""One place that describes a test the same way for every file in this folder."""

from __future__ import annotations

from core.test_meta import flow_case


def case(tc_id: str, title: str, *, submodule: str, severity: str = "High", endpoint: str = "", expected: str = ""):
    layer = tc_id.split("-")[1]
    return flow_case(
        tc_id=tc_id, title=title, layer=layer, module="Employee", submodule=submodule, severity=severity,
        description=title, expected=expected or title, api_endpoint=endpoint,
        preconditions=("The test company exists and HR can sign in.",),
        steps=("Create an employee as HR.", "Do what the title says and check the answer."),
    )

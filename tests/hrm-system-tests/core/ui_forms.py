"""
What a user types into each Create form. Labels and tabs come from the form
itself; values come from the factory's records.

Step: (kind, labels, value, tab)   kind = text | select | multi
"""

from __future__ import annotations

from typing import Callable, Dict, List, Optional, Tuple

from .entities import PREFIX, Factory

Step = Tuple[str, Tuple[str, ...], str, Optional[str]]
GENERAL, ADDRESS, LEGAL = "General Information", "Address & Contact", "General & Legal"


def _location(f: Factory, t: str) -> List[Step]:
    return [
        ("select", ("Affiliated Company", "Company"), f.company()["name"], GENERAL),
        ("text", ("Location Name",), f"{PREFIX}Loc {t}", GENERAL),
        ("text", ("Short Name",), f"U{t[:5]}", GENERAL),
        ("select", ("Location Type",), "Headquarters", GENERAL),
        ("text", ("Location ID Prefix",), "101", GENERAL),
        ("select", ("Country",), "Bangladesh", ADDRESS),
        ("select", ("City",), "Dhaka", ADDRESS),
        ("text", ("Address Line 1",), "House 12, Road 5, Gulshan", ADDRESS),
    ]


def _department(f: Factory, t: str) -> List[Step]:
    dtype = f.parent("company_department_type")
    location = f.offered_location()
    return [
        ("select", ("Affiliated Company", "Company"), f.company()["name"], None),
        ("text", ("Department Name",), f"{PREFIX}Dept {t}", None),
        ("text", ("Department ID Prefix",), "201", None),
        ("select", ("Location",), location["name"], None),
        ("multi", ("Department Types",), dtype["department_type"], None),
    ]


FORMS: Dict[str, Callable[[Factory, str], List[Step]]] = {
    "industry": lambda f, t: [
        ("text", ("Industry Name",), f"{PREFIX}Industry {t}", None),
        ("select", ("Industry Type",), "IT", None),
        ("text", ("Description",), "flow test", None),
    ],
    "company_group": lambda f, t: [
        ("text", ("Company Group Name",), f"{PREFIX}Group {t}", None),
        ("text", ("Official Website", "Website"), "https://sqaflow.nexora.test", None),
        ("text", ("Group Description", "Description"), "flow test", None),
    ],
    "company": lambda f, t: [
        ("text", ("Company Name",), f"{PREFIX}Company {t}", LEGAL),
        ("text", ("Short Name",), f"U{t}", LEGAL),
        ("text", ("Employee ID Prefix",), t, LEGAL),
        ("select", ("Company Type",), "Limited Liability", LEGAL),
        ("multi", ("Associated Industries",), f.parent("industry")["name"], LEGAL),
    ],
    "company_location": _location,
    "company_department_type": lambda f, t: [
        ("select", ("Affiliated Company", "Company"), f.company()["name"], None),
        ("text", ("Department Type Name", "Department Type"), f"{PREFIX}Type {t}", None),
        ("text", ("Description",), "flow test", None),
    ],
    "company_department": _department,
    "designation": lambda f, t: [
        ("select", ("Company", "Affiliated Company"), f.company()["name"], None),
        ("text", ("Designation Title",), f"{PREFIX}Title {t}", None),
        ("text", ("Hierarchy Weight",), "5", None),
        ("text", ("Description / Job Responsibilities", "Description"), "flow test", None),
    ],
    "employee_id_settings": lambda f, t: [
        ("select", ("Company", "Affiliated Company"), f.company_without_id_settings()["name"], None),
        ("text", ("Numeric Length (1 - 10)",), "4", None),
        ("text", ("Starting Sequence Number", "Starting Number"), "1", None),
    ],
    "company_relationship": lambda f, t: [
        ("select", ("From Company (Source)",), f.company()["name"], None),
        ("select", ("To Company (Target)",), f.other_company()["name"], None),
        ("select", ("Relationship Type",), "Partner", None),
        ("text", ("Ownership Percentage (%) (Optional)", "Ownership Percentage (%)"), "50", None),
    ],
}

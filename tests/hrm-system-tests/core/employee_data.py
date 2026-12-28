"""
What an employee record is made of: the sections HR fills in, with valid sample data.

Every value is random where the backend insists it is unique (phone numbers, account
numbers, national IDs, e-mail), so two tests, or two runs, never collide.
"""

from __future__ import annotations

import secrets
from dataclasses import dataclass
from typing import Any, Callable, Dict

from .people import EMPLOYEES


def digits(count: int) -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(count))


def phone() -> str:
    return "017" + digits(8)


@dataclass(frozen=True)
class Section:
    key: str
    path: str                       # route under /api/employee/employee/
    body: Callable[[str], Dict[str, Any]]
    change: Dict[str, Any]          # a valid partial update
    by_record_id: bool = False      # emergency contacts: several per employee, addressed by their own id

    def url(self, action: str, pk: Any = "") -> str:
        return f"{EMPLOYEES}/{self.path}/{pk}/{action}/" if pk != "" else f"{EMPLOYEES}/{self.path}/{action}/"


def personal(eid: str) -> Dict[str, Any]:
    return {"employee_id": eid, "employee_gender": "female", "employee_fathers_name": "Sqa Father",
            "employee_mothers_name": "Sqa Mother", "employee_marital_status": "Single",
            "employee_blood_group": "O+", "employee_religion": "Islam", "employee_date_of_birth": "1992-04-05"}


def contact(eid: str) -> Dict[str, Any]:
    return {"employee_id": eid, "employee_personal_contact_no": phone(),
            "employee_personal_email": f"{eid.lower()}.p@example.com", "employee_office_email": f"{eid.lower()}@example.com",
            "employee_present_address": "House 1, Road 1, Gulshan", "employee_permanent_address": "Village Road, Cumilla"}


def bank(eid: str) -> Dict[str, Any]:
    return {"employee_id": eid, "bank_name": "SQA Bank", "branch_name": "Main Branch", "bank_address": "Motijheel, Dhaka",
            "account_holder_name": "SQAFlow Employee", "account_number": digits(12), "account_type": "Salary"}


def emergency(eid: str) -> Dict[str, Any]:
    return {"employee_id": eid, "employee_emergency_contact_name": "Sqa Relative",
            "employee_emergency_contact_relationship": "Father", "employee_emergency_contact_no": phone()}


SECTIONS: Dict[str, Section] = {s.key: s for s in (
    Section("personal", "personal-information", personal, {"employee_religion": "Hinduism"}),
    Section("contact", "contact-information", contact, {"employee_present_address": "House 9, Road 9, Banani"}),
    Section("nationality", "nationality-information",
            lambda eid: {"employee_id": eid, "employee_nationality": "Bangladeshi", "employee_national_id": digits(13)},
            {"employee_passport_number": "A" + digits(8)}),
    Section("education", "educational-information",
            lambda eid: {"employee_id": eid, "employee_highest_achieved_degree": "Bachelor",
                         "employee_highest_achieving_institution_name": "SQA University"},
            {"employee_highest_achieving_institution_name": "SQA Institute of Technology"}),
    Section("experience", "work-experience-information",
            lambda eid: {"employee_id": eid, "employee_previous_organization_name": "Old Company Ltd",
                         "employee_previous_organization_designation": "Officer",
                         "employee_previous_organization_joining_date": "2019-01-01",
                         "employee_previous_organization_leaving_date": "2020-12-31"},
            {"employee_previous_organization_name": "Older Company Ltd"}),
    Section("medical", "medical-history-information",
            lambda eid: {"employee_id": eid, "asthma_history": False, "allergy_history": "Dust"},
            {"asthma_history": True}),
    Section("police", "police-case-information",
            lambda eid: {"employee_id": eid, "police_case_history": False},
            {"police_case_history": True, "police_case_description": "Declared by the employee at hiring."}),
    Section("bank", "bank-information", bank, {"bank_name": "SQA Bank Two"}),
    Section("emergency", "emergency-contact-information", emergency,
            {"employee_emergency_contact_name": "Sqa Relative Changed"}, by_record_id=True),
)}

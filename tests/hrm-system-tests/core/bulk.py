"""Bulk upload of the HRM API: send a file, wait for the check, confirm the import."""

from __future__ import annotations

from typing import Any, Dict, Iterable

import requests

from .api_client import BackendApiClient
from .waits import poll

BUSY = ("QUEUED", "PARSING", "VALIDATING", "COMMITTING")


def upload_csv(api: BackendApiClient, base: str, company_id: int, header: str, rows: Iterable[str],
               name: str = "sqa.csv") -> requests.Response:
    body = "\n".join([header, *rows]) + "\n"
    return api.post(f"{base}/upload/csv/", data={"company_id": company_id},
                    files={"file": (name, body.encode("utf-8"), "text/csv")})


def finished(api: BackendApiClient, base: str, job_id: str, timeout: float = 60) -> Dict[str, Any]:
    """The job once the server is done with its current step."""
    job: Dict[str, Any] = {}

    def done() -> bool:
        nonlocal job
        job = api.get(f"{base}/{job_id}/status/").json()["data"]
        return job["status"] not in BUSY

    poll(done, timeout=timeout, what=f"bulk job {job_id} to finish its step", every=1.0)
    return job


EMPLOYEE_COLUMNS = (
    "employee_id", "first_name", "middle_name", "last_name", "department", "designation", "appointment_location",
    "working_location", "hiring_date", "joining_date", "gender", "fathers_name", "mothers_name", "marital_status",
    "spouse_name", "blood_group", "religion", "date_of_birth", "nationality", "national_id", "passport_number", "ssn",
    "personal_contact", "alternative_contact", "office_contact", "personal_email", "office_email", "present_address",
    "permanent_address", "bank_name", "branch_name", "bank_address", "account_holder_name", "account_number",
    "account_type", "salary_structure", "effective_from", "custom_base_salary", "custom_hourly_rate",
)


def employee_workbook(api: BackendApiClient, base: str, company_id: int, rows: Iterable[Dict[str, Any]]) -> bytes:
    """The company's own template, filled in below its header row."""
    import io

    import openpyxl

    template = api.get(f"{base}/template/excel/", params={"company_id": company_id})
    assert template.status_code == 200, f"Template: HTTP {template.status_code} {template.text[:200]}"
    book = openpyxl.load_workbook(io.BytesIO(template.content))
    sheet = book["Template"]
    header = next(r for r in range(1, 12) if (sheet.cell(row=r, column=1).value or "") == "Employee ID *")
    for offset, row in enumerate(rows, start=1):
        for column, key in enumerate(EMPLOYEE_COLUMNS, start=1):
            if row.get(key) not in (None, ""):
                sheet.cell(row=header + offset, column=column, value=row[key])
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def upload_excel(api: BackendApiClient, base: str, company_id: int, content: bytes,
                 name: str = "employees.xlsx") -> requests.Response:
    kind = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return api.post(f"{base}/upload/excel/", data={"company_id": company_id}, files={"file": (name, content, kind)})

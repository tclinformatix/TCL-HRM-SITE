"""Creates the ERP setup HRM needs on the server in .env: approval layers and employee cost centers.

    python tools/erp_setup.py                                  # shows the plan, changes nothing
    python tools/erp_setup.py --apply                          # creates what is missing
    python tools/erp_setup.py --apply --approver MTX1001 --cost-center "Head Office"

Only what is missing is added, for the HR account's company (or FLOW_COMPANY_ID). A setup that already
has an approval layer, and an employee who already has a cost center, are left as they are.
`python -m pytest -m "erp_ready and readonly"` checks the result.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

SUITE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SUITE))

from core.api_client import BackendApiClient  # noqa: E402
from core.config import assert_safe_target  # noqa: E402  (loads .env)
from core.payroll_books import PayrollBooks, _rows  # noqa: E402
from core.people import TestOrg, ok  # noqa: E402
from tests.smoke.test_erp_ready import SM, TASK_TYPES  # noqa: E402

ENGINES = f"{SM}/signatory-engine"
LAYERS = f"{SM}/signatory-layer"
UTILS = f"{SM}/signatory-utils"


def erp_has_employee(erp: BackendApiClient, company_id: str, employee_id: str) -> bool:
    page = 1
    while True:  # the list comes in pages, and its search does not match an employee ID
        found = ok(erp.get(f"{UTILS}/signatory-layer/", params={
            "employee": "true", "company_id": company_id, "employees_page": page}), "ERP employees")["employees"]
        if any(e["employee_id"] == employee_id for e in found["results"]):
            return True
        if not found.get("next"):
            return False
        page += 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--apply", action="store_true", help="create what is missing (without it, only the plan)")
    parser.add_argument("--approver", help="employee ID of the approver (default: the HR account's own)")
    parser.add_argument("--cost-center", help="cost center for employees who have none")
    options = parser.parse_args()

    backend, erp_url = os.getenv("FLOW_BACKEND_URL", ""), os.getenv("FLOW_ERP_URL", "")
    username = os.getenv("FLOW_HR_USERNAME") or os.getenv("FLOW_USERNAME")
    password = os.getenv("FLOW_HR_PASSWORD") or os.getenv("FLOW_PASSWORD")
    if not (backend and erp_url and username and password):
        sys.exit("Set E2E_TARGET (or FLOW_BACKEND_URL and FLOW_ERP_URL) and the HR account in .env.")
    for url in (backend, erp_url):
        assert_safe_target(url)

    hr = BackendApiClient(backend, timeout=60)
    ok(hr.stay_signed_in(username, password), "HR sign-in")
    own = hr.own_details()
    erp = BackendApiClient(erp_url, timeout=60)
    erp.access_token, erp.renew = hr.access_token, hr.renew

    hrm_company = str(os.getenv("FLOW_COMPANY_ID") or own.get("company_id"))
    companies = ok(erp.get(f"{UTILS}/engine/", params={"static": "true"}), "ERP companies")["companies"]
    company = next((c for c in companies if c["reference_id"] == hrm_company), None)
    if not company:
        sys.exit(f"HRM company {hrm_company} is not in the ERP.")
    company_id = company["id"]
    approver = options.approver or own.get("employee_id") or username
    name = company.get("company_name") or company.get("name")
    print(f"ERP: {erp_url}\nCompany: {name} (HRM id {hrm_company}, ERP id {company_id})\nApprover: {approver}")
    print("MODE:", "APPLY - creating what is missing" if options.apply else "PLAN ONLY - nothing is changed")

    if not erp_has_employee(erp, company_id, approver):
        sys.exit(f"Approver {approver} is not an employee of this company in the ERP. Pass --approver.")

    kinds = ok(erp.get(f"{UTILS}/engine/", params={"content_type": "true"}), "ERP request types")
    kinds = {r["label"]: r for r in kinds["content_type"]["results"] if r.get("task_type_id")}
    engines = ok(erp.get(f"{ENGINES}/fetch-erp-signatory-engine/", params={
        "company_id": company_id, "page_size": 100}), "ERP approval setups")["results"]

    print(f"\nRequest types the ERP knows: {sorted(kinds) or 'none'}\n\nApproval setups:")
    unknown = []
    for task_type in TASK_TYPES:
        label = task_type.replace("_", " ").title()
        mine = [e for e in engines if e["task_type"] == label]
        engine = next((e for e in mine if not e.get("location")), mine[0] if mine else None)
        if engine:
            layers = ok(erp.get(f"{LAYERS}/fetch-erp-signatory-layers/", params={
                "engine_pk": engine["id"], "page_size": 100}), "Layers")["results"]
            if layers:
                print(f"  {label}: already set up, left as it is")
                continue
        elif label not in kinds:
            unknown.append(label)
            print(f"  {label}: CANNOT ADD - the ERP has no such request type yet")
            continue
        print(f"  {label}: {'add a layer' if engine else 'create the setup and a layer'}")
        if not options.apply:
            continue
        engine = engine or ok(erp.post(f"{ENGINES}/create-erp-signatory-engine/", json_body={
            "company": company_id, "task_content_type": kinds[label]["id"], "task_type": kinds[label]["task_type_id"],
            "name": f"{label} approval", "is_active": True}), f"Create the {label} setup")
        ok(erp.post(f"{LAYERS}/create-erp-signatory-layer/", json_body={
            "engine": engine["id"], "layer_number": 1, "name": "Layer 1", "can_override": True,
            "signatories": [approver]}), f"Create the {label} layer")

    books = PayrollBooks(erp, TestOrg.__new__(TestOrg), company_id)
    unassigned = books.status()["unassigned_employees"]
    centres = _rows(books._get("cost-center/fetch/", "List cost centers"))
    names = [c["cost_center_name"] for c in centres]
    wanted = options.cost_center or (names[0] if len(names) == 1 else None)
    print(f"\nEmployees without a cost center: {len(unassigned)}\nCost centers: {names or 'none'}")
    if unassigned:
        centre = next((c for c in centres if c["cost_center_name"] == wanted), None)
        if not centre:
            print('  Choose one and pass --cost-center "<name>".')
        else:
            print(f"  assign {len(unassigned)} employee(s) to {wanted!r}")
            if options.apply:
                books._post("payroll-employee-cost-center/bulk-assign/", "Assign cost centers", {
                    "company": company_id,
                    "assignments": [{"employee": e["employee_id"], "cost_center": centre["id"]} for e in unassigned]})
    if unknown:
        print("\nThe ERP learns a request type from its first submission in HRM. Submit one request of each "
              "missing type, then run this again.")
    print("\nDone." if options.apply else "\nNothing was changed. Add --apply to create the above.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

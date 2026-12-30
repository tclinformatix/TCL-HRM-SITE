"""
ERP business flows against a running server, through the API.

The ERP has no login of its own: the token comes from the HRM backend. Accounts and the test company
are read from the shell, then erp-system-tests/.env, then the .env of hrm-system-tests.
Records are created in the test company only, with "SQAFlow" in their names.
"""

from __future__ import annotations

import json
import os
import re
import secrets
import time
from pathlib import Path
from urllib.parse import urlparse

import pytest
import requests
from dotenv import load_dotenv

HERE = Path(__file__).resolve().parent
TESTS = HERE.parent

load_dotenv(HERE / ".env", override=False)
load_dotenv(TESTS / "hrm-system-tests" / ".env", override=False)


def _addresses() -> dict:
    """E2E_TARGET (default: staging) names an entry of the shared environments.json."""
    table = json.loads((TESTS / "hrm-shared" / "environments.json").read_text(encoding="utf-8"))
    entry = dict(table[os.getenv("E2E_TARGET", "staging").lower()])
    entry["backend"] = os.getenv("ERP_QA_AUTH_URL") or entry["backend"]
    entry["erp"] = os.getenv("ERP_QA_URL") or entry["erp"]
    return entry


URLS = _addresses()
COMPANY_NUMBER = os.getenv("ERP_QA_COMPANY_ID") or os.getenv("FLOW_COMPANY_ID") or ""


def describe(resp: requests.Response) -> str:
    title = re.search(r"<title>(.*?)</title>", resp.text, re.S)
    return (f"{resp.request.method} {resp.request.path_url} -> HTTP {resp.status_code}: "
            f"{(title.group(1) if title else resp.text)[:300].strip()}")


class Erp:
    def __init__(self, identifier: str, password: str):
        self.identifier, self.password = identifier, password
        self.session = requests.Session()
        self.sign_in()

    def sign_in(self) -> None:
        resp = requests.post(f"{URLS['backend']}/api/auth/login/",
                             json={"identifier": self.identifier, "password": self.password}, timeout=60)
        assert resp.status_code == 200, f"Sign-in failed: HTTP {resp.status_code} {resp.text[:200]}"
        self.session.headers["Authorization"] = f"Bearer {resp.json()['access']}"

    def request(self, method: str, path: str, **kwargs) -> requests.Response:
        time.sleep(0.15)
        kwargs.setdefault("timeout", 90)
        resp = self.session.request(method, f"{URLS['erp']}{path}", **kwargs)
        if resp.status_code == 401:  # the token lasts 30 minutes
            self.sign_in()
            resp = self.session.request(method, f"{URLS['erp']}{path}", **kwargs)
        return resp

    def get(self, path: str, **params) -> requests.Response:
        return self.request("GET", path, params=params)

    def post(self, path: str, body: dict) -> requests.Response:
        return self.request("POST", path, json=body)

    def create(self, path: str, body: dict) -> str:
        """Create a record and return its id, or fail with what the server said."""
        resp = self.post(path, body)
        assert resp.status_code in (200, 201), f"{describe(resp)}\nsent: {json.dumps(body)}"
        found = record_id(resp.json())
        assert found, f"No id in the answer: {describe(resp)}"
        return found

    def rows(self, path: str, **params) -> list:
        resp = self.get(path, **params)
        assert resp.status_code == 200, describe(resp)
        body = resp.json()
        for key in ("results", "data"):
            if isinstance(body, dict) and isinstance(body.get(key), (list, dict)):
                body = body[key]
        assert isinstance(body, list), f"Not a list: {describe(resp)}"
        return body


def accounts_of(erp: Erp, company: str) -> dict:
    """{name: id} of the company's own posting accounts. Without `company_uuid` the ERP lists everyone's."""
    resp = erp.get("/api/accounting/account/get-accounts/", company_uuid=company)
    assert resp.status_code == 200, describe(resp)
    body = resp.json()
    rows = body.get("mother_coa", body) if isinstance(body, dict) else body
    return {a["name"]: a["id"] for a in rows if not a.get("is_header") and a.get("is_active", True)}


def record_id(body) -> str:
    """The id of a created record: at the top, or one level down under `data` or the record's name."""
    if not isinstance(body, dict):
        return ""
    if body.get("id"):
        return str(body["id"])
    for value in body.values():
        if isinstance(value, dict) and value.get("id"):
            return str(value["id"])
    return ""


def pytest_configure(config: pytest.Config) -> None:
    for url in (URLS["erp"], URLS["backend"]):
        host = (urlparse(url).hostname or "").lower()
        if host not in {"localhost", "127.0.0.1"} and not {"staging", "test", "dev", "sandbox"} & set(re.split(r"[.-]", host)):
            raise pytest.UsageError(f"Refusing to create records on {host!r}: not staging or a local server.")


# -- a flow stops at its first failed step -------------------------------------

def pytest_runtest_makereport(item, call):
    if call.excinfo is not None and not call.excinfo.errisinstance(pytest.skip.Exception):
        item.parent._failed_step = item.name


def pytest_runtest_setup(item):
    failed = getattr(item.parent, "_failed_step", None)
    if failed:
        pytest.skip(f"an earlier step failed: {failed}")


@pytest.fixture(scope="session")
def erp() -> Erp:
    user, password = os.getenv("FLOW_ADMIN_USERNAME"), os.getenv("FLOW_ADMIN_PASSWORD")
    if not (user and password):
        pytest.skip("Set FLOW_ADMIN_USERNAME and FLOW_ADMIN_PASSWORD.")
    return Erp(user, password)


@pytest.fixture(scope="session")
def approver() -> Erp:
    """The HR account: the person the flows name as signatory."""
    user, password = os.getenv("FLOW_HR_USERNAME"), os.getenv("FLOW_HR_PASSWORD")
    if not (user and password):
        pytest.skip("Set FLOW_HR_USERNAME and FLOW_HR_PASSWORD.")
    return Erp(user, password)


@pytest.fixture(scope="session")
def approver_id(approver: Erp) -> str:
    resp = requests.get(f"{URLS['backend']}/api/auth/get-user-details/",
                        headers=approver.session.headers, timeout=60)
    assert resp.status_code == 200, describe(resp)
    body = resp.json()
    details = body.get("user_information") or body.get("user") or {}
    assert details.get("employee_id"), "The HR account has no employee record."
    return details["employee_id"]


def approval_chain(erp: Erp, company: str, model: str, signatory: str) -> None:
    """The company's approval chain for one document type, made once: one layer, one signatory."""
    types = erp.get("/api/system-manager/signatory-utils/content-list/", company=company, company_id=company)
    assert types.status_code == 200, describe(types)
    listed = types.json()
    listed = listed if isinstance(listed, list) else listed["data"]
    content_type = next(t["id"] for t in listed if t["model_name"] == model)
    engines = erp.rows("/api/system-manager/signatory-engine/fetch-erp-signatory-engine/",
                       company=company, company_id=company, page_size=100)
    engine = next((e["id"] for e in engines
                   if e["task_content_type"] == content_type and not e["location"]), None)
    if engine is None:
        resp = erp.post("/api/system-manager/signatory-engine/create-erp-signatory-engine/",
                        {"company": company, "task_content_type": content_type,
                         "name": f"SQAFlow {model}", "is_active": True})
        assert resp.status_code in (200, 201), describe(resp)
        engine = record_id(resp.json())
    layers = erp.rows("/api/system-manager/signatory-layer/fetch-erp-signatory-layers/", engine_pk=engine)
    if not layers:
        resp = erp.post("/api/system-manager/signatory-layer/create-erp-signatory-layer/",
                        {"engine": engine, "name": "Layer 1", "signatories": [signatory]})
        assert resp.status_code in (200, 201), describe(resp)


@pytest.fixture(scope="session")
def company(erp: Erp) -> str:
    """The ERP's own id of the test company (the HRM number is its `reference_id`)."""
    if not COMPANY_NUMBER:
        pytest.skip("Set FLOW_COMPANY_ID to the company the flows may use.")
    resp = erp.get("/api/analytics/scope/")
    assert resp.status_code == 200, describe(resp)
    for row in resp.json()["data"]["companies"]:
        if str(row["reference_id"]) == str(COMPANY_NUMBER):
            assert "SQAFlow" in row["name"], f"Company {row['name']!r} is not a test company."
            return row["id"]
    raise AssertionError(f"HRM company {COMPANY_NUMBER} has not reached the ERP.")


@pytest.fixture(scope="session")
def tag() -> str:
    """Marks the records of one run, so that names never collide."""
    return secrets.token_hex(3).upper()


@pytest.fixture(scope="module")
def made() -> dict:
    """Ids handed from one step of a flow to the next."""
    return {}

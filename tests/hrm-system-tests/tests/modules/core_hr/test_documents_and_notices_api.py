"""Core HR master data and notices: HR creates, reads, edits and removes each record."""

from __future__ import annotations

import secrets

import pytest

from core.people import ok
from core.test_meta import flow_case

CATEGORY = "/api/core_hr/document-category"
TYPE = "/api/core_hr/document-types"
NOTICE = "/api/core_hr/notices"


def _case(tc_id: str, title: str, endpoint: str):
    return flow_case(
        tc_id=tc_id, title=title, layer="B", module="Core HR", submodule="Documents and notices", severity="High",
        description=title, expected=title, api_endpoint=endpoint, preconditions=("HR can sign in.",), steps=(title,),
    )


def _create_category(api):
    return ok(api.post(f"{CATEGORY}/create-document-category/", json_body={
        "document_category_name": f"SQAFlow Category {secrets.token_hex(3)}"}), "Create the category")


def _remove_category(api, pk):
    return api.delete(f"{CATEGORY}/{pk}/delete-document-category/")


# The serializer lists `document_description`, which the model does not have, so every create answers 500.
BROKEN_CATEGORY = pytest.mark.xfail(
    strict=True, reason="Known defect: a document category cannot be created (DocumentCategorySerializer lists a "
                        "field the model does not have).")


@_case("CHR-B-001", "A document category can be created, read and removed", f"POST {CATEGORY}/create-document-category/")
@BROKEN_CATEGORY
def test_document_category_lifecycle(hr_api):
    made = _create_category(hr_api)
    read = f"{CATEGORY}/{made['id']}/fetch-individual-document-category/"
    ok(hr_api.get(read), "Read the category")
    ok(_remove_category(hr_api, made["id"]), "Remove the category", 204)
    assert hr_api.get(read).status_code == 404, "The removed category can still be read."


@_case("CHR-B-002", "A category with a document type cannot be removed until the type is", f"POST {TYPE}/create-document-type/")
@BROKEN_CATEGORY
def test_document_type_holds_its_category(hr_api):
    category = _create_category(hr_api)
    made = ok(hr_api.post(f"{TYPE}/create-document-type/", json_body={
        "document_category": category["id"], "document_type_name": f"SQAFlow Type {secrets.token_hex(3)}"}),
        "Create the type")
    assert _remove_category(hr_api, category["id"]).status_code == 400, "A category in use was removed."
    ok(hr_api.delete(f"{TYPE}/{made['id']}/delete-document-type/"), "Remove the type", 204)
    ok(_remove_category(hr_api, category["id"]), "Remove the empty category", 204)


@_case("CHR-B-003", "A notice is saved as a draft for a department, published and removed", f"POST {NOTICE}/create/")
def test_notice_lifecycle(hr_api, org):
    title = f"SQAFlow notice {secrets.token_hex(3)}"
    code = org.department["department_code"]
    made = ok(hr_api.post(f"{NOTICE}/create/", json_body={
        "company": org.company["id"], "department": code, "title": title,
        "content": "Office closes early on Thursday.", "status": "DRAFT",
        "recipients_data": [{"recipient_type": "DEPARTMENT", "department_codes": [code]}]}), "Create the notice")
    url = f"{NOTICE}/{_data(made)['id']}"
    try:
        assert _data(ok(hr_api.get(f"{url}/fetch-notice/"), "Read the notice"))["title"] == title
        ok(hr_api.patch(f"{url}/publish/", json_body={}), "Publish the notice")
        assert _data(ok(hr_api.get(f"{url}/fetch-notice/"), "Read the notice"))["status"] == "PUBLISHED"
    finally:
        ok(hr_api.delete(f"{url}/delete/"), "Remove the notice", 200, 204)


def _data(body):
    return body.get("data", body) if isinstance(body, dict) else body

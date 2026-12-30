"""
Accounting: a journal voucher. Draft -> lines -> submit -> approval. An unbalanced voucher and a date outside
every open period must be refused with a clear 400, and nothing may be posted.
"""

import datetime

from conftest import accounts_of, approval_chain, describe

ACC = "/api/accounting"
TODAY = datetime.date.today().isoformat()


def _query(company):
    return f"?company={company}&company_id={company}"


def _draft(erp, company, journal, narration, date=TODAY):
    return erp.post(f"{ACC}/journal-entry/create-journal-entry/{_query(company)}",
                    {"company": company, "journal": journal, "date": date, "narration": narration})


def _line(erp, company, entry, account, cost_center, debit, credit):
    resp = erp.post(f"{ACC}/journal-entry/add-journal-line/{_query(company)}",
                    {"entry_id": entry, "account_id": account, "cost_center_id": cost_center,
                     "description": "SQAFlow line", "debit": debit, "credit": credit})
    assert resp.status_code == 201, describe(resp)


def _entry(erp, company, entry):
    resp = erp.get(f"{ACC}/journal-entry/{entry}/fetch-journal-entry/", company=company, company_id=company)
    assert resp.status_code == 200, describe(resp)
    body = resp.json()
    return body.get("data", body)


def test_01_the_company_is_ready_for_accounting(erp, company, made):
    journals = erp.rows(f"{ACC}/journal/fetch-journals/", company=company, company_id=company)
    made["journal"] = next(j["id"] for j in journals if j["allow_manual"])
    centres = erp.rows(f"{ACC}/cost-center/fetch/", company=company, company_id=company)
    made["cost_center"] = centres[0]["id"]
    accounts = accounts_of(erp, company)
    made["cash"], made["expense"] = accounts["SQA Cash"], accounts["SQA Basic Salary"]
    everyone = erp.get(f"{ACC}/account/get-accounts/").json()["mother_coa"]
    made["foreign"] = next(a["id"] for a in everyone
                           if a["name"] == "SQA Cash" and a["id"] not in accounts.values())


def test_02_a_date_with_no_open_period_is_refused(erp, company, made):
    resp = _draft(erp, company, made["journal"], "SQAFlow old date", date="2019-01-01")
    assert resp.status_code == 400, describe(resp)


def test_03_create_a_draft_voucher(erp, company, tag, made):
    resp = _draft(erp, company, made["journal"], f"SQAFlow voucher {tag}")
    assert resp.status_code == 201, describe(resp)
    made["entry"] = resp.json()["id"]


def test_04_add_the_two_sides(erp, company, made):
    _line(erp, company, made["entry"], made["expense"], made["cost_center"], "1250.50", "0")
    _line(erp, company, made["entry"], made["cash"], made["cost_center"], "0", "1250.50")


def test_05_submit_the_balanced_voucher(erp, company, approver_id, made):
    approval_chain(erp, company, "journalentry", approver_id)
    resp = erp.post(f"{ACC}/journal-entry/{made['entry']}/submit-journal-entry/{_query(company)}", {})
    assert resp.status_code == 200, describe(resp)
    assert str(_entry(erp, company, made["entry"])["status"]).upper() != "DRAFT"


def test_06_it_cannot_be_submitted_twice(erp, company, made):
    resp = erp.post(f"{ACC}/journal-entry/{made['entry']}/submit-journal-entry/{_query(company)}", {})
    assert resp.status_code == 400, describe(resp)


def test_07_the_signatory_approves_it(erp, company, approver, made):
    inbox = approver.rows("/api/system-manager/signatory-layer-approval/fetch-employee-approvals/",
                          status="Pending", page_size=100)
    mine = [a for a in inbox if str(a.get("task_object_id")) == made["entry"]]
    assert mine, f"The voucher is not in the signatory's approval list ({len(inbox)} other items)."
    resp = approver.post(f"/api/system-manager/signatory-layer-approval/{mine[0]['id']}/approve/",
                         {"comments": "SQAFlow approval"})
    assert resp.status_code == 200, describe(resp)


def test_08_the_voucher_ends_up_posted(erp, company, made):
    status = str(_entry(erp, company, made["entry"])["status"]).upper()
    if status != "POSTED":
        resp = erp.post(f"{ACC}/journal-entry/{made['entry']}/post-journal-entry/{_query(company)}", {})
        assert resp.status_code == 200, describe(resp)
        status = str(_entry(erp, company, made["entry"])["status"]).upper()
    assert status == "POSTED"


def test_09_an_unbalanced_voucher_is_refused(erp, company, tag, made):
    resp = _draft(erp, company, made["journal"], f"SQAFlow unbalanced {tag}")
    assert resp.status_code == 201, describe(resp)
    entry = resp.json()["id"]
    _line(erp, company, entry, made["expense"], made["cost_center"], "100.00", "0")
    _line(erp, company, entry, made["cash"], made["cost_center"], "0", "99.00")
    resp = erp.post(f"{ACC}/journal-entry/{entry}/submit-journal-entry/{_query(company)}", {})
    assert resp.status_code == 400, describe(resp)
    assert str(_entry(erp, company, entry)["status"]).upper() == "DRAFT", "The refused voucher did not stay a draft."


def test_10_another_companys_account_is_refused(erp, company, tag, made):
    resp = _draft(erp, company, made["journal"], f"SQAFlow foreign account {tag}")
    assert resp.status_code == 201, describe(resp)
    resp = erp.post(f"{ACC}/journal-entry/add-journal-line/{_query(company)}",
                    {"entry_id": resp.json()["id"], "account_id": made["foreign"],
                     "cost_center_id": made["cost_center"], "description": "SQAFlow line",
                     "debit": "10", "credit": "0"})
    assert resp.status_code == 400, f"An account of another company was taken onto this voucher: {describe(resp)}"

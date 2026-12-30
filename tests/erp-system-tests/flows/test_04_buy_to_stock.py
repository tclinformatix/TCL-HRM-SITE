"""
Buying: purchase order -> approval -> goods receipt -> approval -> the stock is there, awaiting quality check.
Over-receiving and a second use of one challan number must be refused.
"""

import datetime

from conftest import accounts_of, approval_chain, describe

INV = "/api/inventory-management"
PO = "/api/procurement/purchase-order"
GRN = f"{INV}/receiving/grn"
APPROVALS = "/api/system-manager/signatory-layer-approval"
TODAY = datetime.date.today().isoformat()


def _approve(approver, object_id):
    inbox = approver.rows(f"{APPROVALS}/fetch-employee-approvals/", status="Pending", page_size=100)
    mine = [a for a in inbox if str(a.get("task_object_id")) == object_id]
    assert mine, f"The document is not in the signatory's approval list ({len(inbox)} other items)."
    resp = approver.post(f"{APPROVALS}/{mine[0]['id']}/approve/", {"comments": "SQAFlow approval"})
    assert resp.status_code == 200, describe(resp)


def _po(erp, company, po_id):
    resp = erp.get(f"{PO}/purchase-orders/{po_id}/detail/", company=company, company_id=company)
    assert resp.status_code == 200, describe(resp)
    body = resp.json()
    return body.get("data", body)


def _quantity(erp, path, company, item):
    rows = erp.rows(path, company=company, company_id=company, item=item, page_size=100)
    return sum(float(r.get("quantity_in", r.get("quantity")) or 0) - float(r.get("quantity_out") or 0)
               for r in rows if str(r.get("item")) == item)


def test_01_what_is_bought_and_from_whom(erp, company, tag, made):
    configs = erp.get("/api/accounting/configuration/get-configs/", company=company, company_id=company).json()
    made["currency"] = next(c["currency"] for c in configs if c["company"] == company)
    made["uom"] = erp.create(f"{INV}/uom/create-uom/",
                             {"company": company, "name": f"SQAFlow Bag {tag}", "symbol": f"B{tag}"})
    asset = accounts_of(erp, company)["SQA Salary Advances"]
    category = erp.create(f"{INV}/item-category/create-category/",
                          {"company": company, "name": f"SQAFlow Material {tag}",
                           "valuation_method": "WEIGHTED_AVG", "is_active": True,
                           "inventory_account": asset})
    sub = erp.create(f"{INV}/item-subcategory/create-subcategory/",
                     {"category": category, "name": f"SQAFlow Cement {tag}"})
    made["item"] = erp.create(f"{INV}/item/create-item/",
                              {"company": company, "sub_category": sub, "name": f"SQAFlow Cement bag {tag}",
                               "base_uom": made["uom"], "purchase_uom": made["uom"], "sale_uom": made["uom"],
                               "is_stock_item": True})
    centres = erp.rows("/api/accounting/cost-center/fetch/", company=company, company_id=company)
    made["warehouse"] = erp.create(f"{INV}/warehouse/create-warehouse/",
                                   {"name": f"SQAFlow Yard {tag}", "warehouse_type": "YARD",
                                    "cost_center": centres[0]["id"], "address": "QA lane 2", "is_active": True})
    made["vendor"] = erp.create(f"/api/vendor-management/vendors/create-vendor/?company={company}&company_id={company}",
                                {"company": company, "vendor_name": f"SQAFlow Mill {tag}", "office_address": "QA",
                                 "bank_name": "SQAFlow Bank", "branch_name": "Main", "account_name": "Mill",
                                 "account_no": "99887766", "bank_routing_no": "123456789"})


def _order(company, tag, made, lines):
    return {"company_id": company, "po_creation_type": "direct", "supplier_id": made["vendor"],
            "order_date": TODAY, "description": f"SQAFlow order {tag}", "line_items": lines,
            "expected_delivery_date": TODAY, "delivery_address": "QA lane 2",
           
            "delivery_contact_person_contact_no": "01700000000", "terms_and_conditions_text": "",
            "purchase_currency_id": made["currency"], "exchange_currency_id": made["currency"]}


def test_02_an_order_without_lines_is_refused(erp, company, tag, made):
    resp = erp.post(f"{PO}/purchase-orders/create/", _order(company, tag, made, []))
    assert resp.status_code == 400, describe(resp)


def test_03_raise_a_purchase_order(approver, company, tag, made):
    # buying is done by a person: the account needs an employee record
    made["po"] = approver.create(f"{PO}/purchase-orders/create/", _order(company, tag, made, [
        {"item_id": made["item"], "order_unit_id": made["uom"], "ordered_quantity": "10", "unit_price": "550"}]))


def test_04_the_totals_follow_the_line(erp, company, made):
    order = _po(erp, company, made["po"])
    assert "5500" in str(order), "Ten bags at 550 should total 5,500."
    lines = order.get("line_items") or order.get("lines")
    made["po_line"] = lines[0]["id"]


def test_05_submit_and_approve_the_order(erp, company, approver, approver_id, made):
    approval_chain(erp, company, "purchaseorder", approver_id)
    resp = erp.post(f"{PO}/purchase-orders/{made['po']}/submit/", {})
    assert resp.status_code in (200, 201), describe(resp)
    _approve(approver, made["po"])
    assert str(_po(erp, company, made["po"])["status"]).upper() == "APPROVED"


def test_06_more_than_ordered_cannot_be_received(approver, tag, made):
    resp = approver.post(f"{GRN}/create/", {"purchase_order_id": made["po"], "warehouse_id": made["warehouse"],
                                       "challan_no": f"OVER-{tag}", "receive_date": TODAY,
                                       "lines": [{"po_line_item_id": made["po_line"], "received_quantity": "11"}]})
    body = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
    refused = resp.status_code == 400 or bool(body.get("line_errors") or body.get("errors"))
    assert refused, f"Receiving 11 of 10 ordered was accepted: {describe(resp)}"
    lines = (body.get("data") or {}).get("lines") or []
    assert not lines, "A receipt line for more than was ordered was saved."


def test_07_receive_the_goods(approver, tag, made):
    made["grn"] = approver.create(f"{GRN}/create/",
                             {"purchase_order_id": made["po"], "warehouse_id": made["warehouse"],
                              "challan_no": f"CH-{tag}", "receive_date": TODAY,
                              "lines": [{"po_line_item_id": made["po_line"], "received_quantity": "10"}]})


def test_08_the_same_challan_twice_is_refused(approver, tag, made):
    resp = approver.post(f"{GRN}/create/", {"purchase_order_id": made["po"], "warehouse_id": made["warehouse"],
                                       "challan_no": f"CH-{tag}", "receive_date": TODAY,
                                       "lines": [{"po_line_item_id": made["po_line"], "received_quantity": "1"}]})
    assert resp.status_code == 400, describe(resp)


def test_09_approve_the_receipt(erp, company, approver, approver_id, made):
    journals = erp.rows("/api/accounting/journal/fetch-journals/", company=company, company_id=company)
    resp = erp.post("/api/procurement/procurement-accounting-config/set-config/",
                    {"company": company, "default_ap_account": accounts_of(erp, company)["SQA Salary Payable"],
                     "default_grn_journal": journals[0]["id"]})
    assert resp.status_code in (200, 201), describe(resp)
    approval_chain(erp, company, "goodsreceiptnote", approver_id)
    resp = erp.post(f"{GRN}/{made['grn']}/submit-approval/", {})
    assert resp.status_code in (200, 201), describe(resp)
    _approve(approver, made["grn"])


def test_10_the_stock_ledger_takes_the_goods_into_quarantine(erp, company, made):
    assert _quantity(erp, f"{INV}/stock/ledger/fetch/", company, made["item"]) == 10


def test_11_the_stock_balance_screen_shows_it(erp, company, made):
    held = _quantity(erp, f"{INV}/stock/balance/fetch/", company, made["item"])
    assert held == 10, f"The ledger has 10 bags, the balance screen shows {held:g}."

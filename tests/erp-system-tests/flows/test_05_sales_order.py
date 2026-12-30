"""Selling: customer and item -> sales order -> approval. Totals, discount and bad quantities are checked."""

import datetime

from conftest import approval_chain, describe

INV = "/api/inventory-management"
SO = "/api/sales/sales-orders"
APPROVALS = "/api/system-manager/signatory-layer-approval"
TODAY = datetime.date.today().isoformat()


def _query(company):
    return f"?company={company}&company_id={company}"


def _order(company, made, quantity, **extra):
    return {"company": company, "company_id": company, "customer": made["customer"], "document_date": TODAY,
            "order_type": "STANDARD",
            "lines": [{"item": made["item"], "uom": made["uom"], "quantity": quantity, "unit_price": "900",
                       "discount_percent": "10"}], **extra}


def _fetch(erp, company, order):
    resp = erp.get(f"{SO}/{order}/detail/", company=company, company_id=company)
    assert resp.status_code == 200, describe(resp)
    body = resp.json()
    return body.get("data", body)


def test_01_a_customer_and_something_to_sell(erp, company, tag, made):
    made["uom"] = erp.create(f"{INV}/uom/create-uom/",
                             {"company": company, "name": f"SQAFlow Box {tag}", "symbol": f"X{tag}"})
    category = erp.create(f"{INV}/item-category/create-category/",
                          {"company": company, "name": f"SQAFlow Products {tag}",
                           "valuation_method": "WEIGHTED_AVG", "is_active": True})
    sub = erp.create(f"{INV}/item-subcategory/create-subcategory/",
                     {"category": category, "name": f"SQAFlow Tiles {tag}"})
    made["item"] = erp.create(f"{INV}/item/create-item/",
                              {"company": company, "sub_category": sub, "name": f"SQAFlow Tile box {tag}",
                               "base_uom": made["uom"], "sale_uom": made["uom"], "purchase_uom": made["uom"],
                               "is_stock_item": True})
    made["customer"] = erp.create(f"/api/customer-management/customers/create/{_query(company)}",
                                  {"company": company, "customer_name": f"SQAFlow Shop {tag}",
                                   "customer_type": "COMPANY", "credit_limit": "1000000"})


def test_02_a_zero_quantity_is_refused(erp, company, made):
    resp = erp.post(f"{SO}/create/{_query(company)}", _order(company, made, "0"))
    assert resp.status_code == 400, describe(resp)


def test_03_take_an_order(erp, company, made):
    made["order"] = erp.create(f"{SO}/create/{_query(company)}", _order(company, made, "4"))


def test_04_the_total_is_price_less_discount(erp, company, made):
    order = _fetch(erp, company, made["order"])
    line = order["lines"][0]
    assert float(line["gross_amount"]) == 3600 and float(line["net_amount"]) == 3240, line


def test_05_submit_and_approve(erp, company, approver, approver_id, made):
    approval_chain(erp, company, "salesorder", approver_id)
    resp = erp.post(f"{SO}/{made['order']}/submit-approval/{_query(company)}", {})
    assert resp.status_code in (200, 201), describe(resp)
    inbox = approver.rows(f"{APPROVALS}/fetch-employee-approvals/", status="Pending", page_size=100)
    mine = [a for a in inbox if str(a.get("task_object_id")) == made["order"]]
    if mine:
        resp = approver.post(f"{APPROVALS}/{mine[0]['id']}/approve/", {"comments": "SQAFlow approval"})
        assert resp.status_code == 200, describe(resp)
    status = str(_fetch(erp, company, made["order"])["status"]).upper()
    assert status not in ("DRAFT", "PENDING_APPROVAL", "REJECTED"), f"The order is still {status}."


def test_06_an_approved_order_cannot_be_submitted_again(erp, company, made):
    resp = erp.post(f"{SO}/{made['order']}/submit-approval/{_query(company)}", {})
    assert resp.status_code == 400, describe(resp)

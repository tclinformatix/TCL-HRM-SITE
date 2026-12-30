"""Inventory setup: unit -> category -> sub-category -> item -> warehouse, then each is found again."""

from conftest import describe

INV = "/api/inventory-management"


def test_01_create_a_unit_of_measure(erp, company, tag, made):
    made["uom"] = erp.create(f"{INV}/uom/create-uom/",
                             {"company": company, "name": f"SQAFlow Piece {tag}", "symbol": f"P{tag}"})


def test_02_the_same_unit_twice_is_refused(erp, company, tag, made):
    resp = erp.post(f"{INV}/uom/create-uom/",
                    {"company": company, "name": f"SQAFlow Piece {tag}", "symbol": f"P{tag}"})
    assert resp.status_code == 400, f"A duplicate unit was not refused cleanly: {describe(resp)}"


def test_03_create_a_category(erp, company, tag, made):
    made["category"] = erp.create(f"{INV}/item-category/create-category/",
                                  {"company": company, "name": f"SQAFlow Goods {tag}",
                                   "valuation_method": "WEIGHTED_AVG", "is_active": True})


def test_04_create_a_sub_category(erp, tag, made):
    made["sub_category"] = erp.create(f"{INV}/item-subcategory/create-subcategory/",
                                      {"category": made["category"], "name": f"SQAFlow Parts {tag}"})


def test_05_create_an_item(erp, company, tag, made):
    made["item"] = erp.create(f"{INV}/item/create-item/",
                              {"company": company, "sub_category": made["sub_category"],
                               "name": f"SQAFlow Bolt {tag}", "base_uom": made["uom"],
                               "purchase_uom": made["uom"], "sale_uom": made["uom"], "is_stock_item": True})


def test_06_an_item_of_no_type_is_refused(erp, company, tag, made):
    resp = erp.post(f"{INV}/item/create-item/",
                    {"company": company, "sub_category": made["sub_category"], "name": f"SQAFlow Nothing {tag}",
                     "base_uom": made["uom"]})
    assert resp.status_code == 400, describe(resp)


def test_07_the_item_is_in_the_list(erp, company, tag, made):
    rows = erp.rows(f"{INV}/item/fetch-items/", company=company, company_id=company, search=tag, page_size=50)
    assert any(str(r.get("id")) == made["item"] for r in rows), f"Item {made['item']} is missing from the list."


def test_08_create_a_warehouse(erp, company, tag, made):
    centres = erp.rows("/api/accounting/cost-center/fetch/", company=company, company_id=company)
    assert centres, "The test company has no cost center."
    made["warehouse"] = erp.create(f"{INV}/warehouse/create-warehouse/",
                                   {"name": f"SQAFlow Store {tag}", "warehouse_type": "CENTRAL",
                                    "cost_center": centres[0]["id"], "address": "QA lane 1", "is_active": True})


def test_09_the_warehouse_is_in_the_list(erp, company, tag, made):
    rows = erp.rows(f"{INV}/warehouse/fetch-warehouses/", company=company, company_id=company, search=tag)
    assert any(str(r.get("id")) == made["warehouse"] for r in rows), "The new warehouse is missing from the list."

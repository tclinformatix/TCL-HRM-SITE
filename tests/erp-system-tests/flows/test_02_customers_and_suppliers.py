"""Parties: a customer and a supplier are created, found again, and cannot be entered twice."""

from conftest import describe

CUSTOMERS = "/api/customer-management/customers"
VENDORS = "/api/vendor-management/vendors"


def _customer(company, tag):
    return {"company": company, "company_id": company, "customer_name": f"SQAFlow Buyer {tag}",
            "customer_type": "COMPANY", "credit_limit": "50000"}


def _vendor(company, tag):
    return {"company": company, "company_id": company, "vendor_name": f"SQAFlow Seller {tag}",
            "country": "Bangladesh", "email": f"seller.{tag.lower()}@example.com", "office_address": "QA lane 1",
            "bank_name": "SQAFlow Bank", "branch_name": "Main", "account_name": f"SQAFlow Seller {tag}",
            "account_no": "1234567890", "bank_routing_no": "123456789"}


def test_01_create_a_customer(erp, company, tag, made):
    made["customer"] = erp.create(f"{CUSTOMERS}/create/?company={company}&company_id={company}",
                                  _customer(company, tag))


def test_02_the_same_customer_twice_is_refused(erp, company, tag, made):
    resp = erp.post(f"{CUSTOMERS}/create/?company={company}&company_id={company}", _customer(company, tag))
    assert resp.status_code == 400, f"A duplicate customer was not refused cleanly: {describe(resp)}"


def test_03_a_negative_credit_limit_is_refused(erp, company, tag, made):
    body = dict(_customer(company, tag), customer_name=f"SQAFlow Negative {tag}", credit_limit="-1")
    resp = erp.post(f"{CUSTOMERS}/create/?company={company}&company_id={company}", body)
    assert resp.status_code == 400, describe(resp)


def test_04_the_customer_is_in_the_list(erp, company, tag, made):
    rows = erp.rows(f"{CUSTOMERS}/fetch/", company=company, company_id=company, search=tag)
    assert any(str(r.get("id")) == made["customer"] for r in rows), "The new customer is missing from the list."


def test_05_half_a_supplier_is_refused(erp, company, tag):
    body = dict(_vendor(company, tag), vendor_name=f"SQAFlow Half {tag}", account_no="")
    resp = erp.post(f"{VENDORS}/create-vendor/?company={company}&company_id={company}", body)
    assert resp.status_code == 400, describe(resp)


def test_05_create_a_supplier(erp, company, tag, made):
    made["vendor"] = erp.create(f"{VENDORS}/create-vendor/?company={company}&company_id={company}",
                                _vendor(company, tag))


def test_06_the_same_supplier_twice_is_refused(erp, company, tag, made):
    resp = erp.post(f"{VENDORS}/create-vendor/?company={company}&company_id={company}", _vendor(company, tag))
    assert resp.status_code == 400, f"A duplicate supplier was not refused cleanly: {describe(resp)}"


def test_07_the_supplier_is_in_the_list(erp, company, tag, made):
    rows = erp.rows(f"{VENDORS}/fetch-vendors/", company=company, company_id=company, search=tag)
    assert any(str(r.get("id")) == made["vendor"] for r in rows), "The new supplier is missing from the list."

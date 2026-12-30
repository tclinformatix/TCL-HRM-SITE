# ERP system tests: business flows

Each file is one flow against a running server, through the API. A flow stops at its first failed step.

| File | Flow |
|---|---|
| `flows/test_01_inventory_setup.py` | unit, category, item, warehouse |
| `flows/test_02_customers_and_suppliers.py` | customer and supplier |
| `flows/test_03_journal_voucher.py` | voucher, approval, posting |
| `flows/test_04_buy_to_stock.py` | purchase order, approval, goods receipt, stock |
| `flows/test_05_sales_order.py` | sales order and approval |

```bash
python -m pytest        # from this folder; needs pytest, requests, python-dotenv
```

- The flows **create records** in the company `FLOW_COMPANY_ID`, and only if its name contains `SQAFlow`.
- They also make that company's approval chains and purchasing account settings when missing.
- Accounts come from `../hrm-system-tests/.env`. `E2E_TARGET` (default `staging`) picks the server.

Not covered yet: goods delivery, sales invoice and receipts, supplier bill and payment, requisition to
material issue, production, and project management.

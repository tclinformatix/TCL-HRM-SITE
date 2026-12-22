# Day 12 — Vendor Management & Inventory Masters, Warehouses & Reason Accounts

> **Date:** 2026-12-22 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 16 routes across 11 submodules):**
> - **Vendor Management (`src/app/(admin)/vendor-management/`):**
>   - `vendor-types` (Arch B Master Data / Quick View: `VendorTypeAttributesModal`, `useVendorTypeTableConfig`, `detail.config.js`, `form.config.js`, `module.config.js`)
>   - `vendors` & `vendors/[id]` (Arch A Full Lifecycle CRUD: `VendorModal`, `TypeAssignModal`, `Capsules`, `DynamicAttributesFields`, `VendorTypesTab`, `VendorCapabilitiesTab`, `useVendorTableConfig`, `useVendorTypeAssignmentTableConfig`, `useVendorCapabilityTableConfig`, `vendorApi.js`)
> - **Inventory Masters (`src/app/(admin)/inventory-management/`):**
>   - `unit-of-measurement` & `unit-of-measurement/[id]` (Arch A, Bulk Upload enabled: `uomApi.js`, `useUomTableConfig`)
>   - `uom-conversion` & `uom-conversion/[id]` (Arch A: `UomFormulaBuilder`, `CreateUomConversionModal`, `formulaEvaluator.js`, `uomConversionApi.js`, `useUomConversionTableConfig`)
>   - `item-category` & `item-category/[id]` (Arch A, Bulk Upload enabled: `CategoryAnalyticsStrip`, `itemCategoryApi.js`, `useItemCategoryTableConfig`, nested Subcategories & Items tabs)
>   - `item-sub-category` & `item-sub-category/[id]` (Arch A, Bulk Upload enabled: `itemSubcategoryApi.js`, `useItemSubCategoryTableConfig`, nested Associated Items tab)
>   - `item` & `item/[id]` (Arch A, Bulk Upload enabled + Clone action: `CreateItemModal`, `CloneItemModal`, `ItemStockPanel`, `ItemSummarySection`, `ItemTypeTrackingFields`, `ItemSuppliersTab`, `ItemUomsTab`, `ItemUomConversionsTab`, `ItemSerialsTab`, `ItemBatchesTab`, `itemApi.js`, `useItemTableConfig`, `useItemSupplierTableConfig`)
>   - `serial` (Arch B Master Data / Quick View: `serialApi.js`, `useSerialTableConfig`)
>   - `batch` (Arch B Master Data / Quick View: `batchApi.js`, `useBatchTableConfig`)
>   - `warehouse-management` & `warehouse-management/[id]` (Arch A + Analytics Dashboard: `WarehouseDashboardSection`, `WarehouseDetailDashboard`, `WarehouseBinLocationsSection`, `BinLocationDetailModal`, `GLReconciliationBanner`, `AlertsPanel`, `MovementTrendChart`, `RankedBarChart`, `StockStatusDonut`, `RecentMovementsList`, `QuickActionsBar`, `StatTile`, `warehouseApi.js`, `binLocationApi.js`, `warehouseDashboardApi.js`)
>   - `adjustment-reason-accounts` (Arch B Master Data / Quick View: `reasonAccountApi.js`, `useReasonAccountTableConfig`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/`):**
> - `vendor/vendor-types.guide.js`, `vendor/vendors.guide.js`, `vendor/vendors.detail.guide.js`
> - `inventory/unit-of-measurement.guide.js`, `inventory/unit-of-measurement.detail.guide.js`, `inventory/uom-conversion.guide.js`, `inventory/uom-conversion.detail.guide.js`
> - `inventory/item-category.guide.js`, `inventory/item-category.detail.guide.js`, `inventory/item-sub-category.guide.js`, `inventory/item-sub-category.detail.guide.js`
> - `inventory/item.guide.js`, `inventory/item.detail.guide.js`, `inventory/warehouse-management.guide.js`, `inventory/warehouse-management.detail.guide.js`, `inventory/adjustment-reason-accounts.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `supplier_management/models.py`: `Vendor` (`:11`), `VendorType` (`:134`), `VendorTypeAttribute` (`:193`), `VendorTypeAssignment` (`:232`), `VendorCapability` (`:261`)
> - `supplier_management/urls_vendor.py` (`/api/vendor-management/vendors/*`, `/api/vendor-management/vendor-types/*`; permission resources `'supplier'` and `'vendor-type'`) and legacy `supplier_management/urls.py` (`/api/procurement/supplier/*`)
> - `inventory_management/models.py`: `ValuationMethods` (`:9`), `UnitOfMeasure` (`:13`), `ConversionType` (`:32`), `VariableType` (`:36`), `OperatorType` (`:44`), `AllowedFunctionType` (`:53`), `UoMConversion` (`:59`), `ItemCategory` (`:159`), `ItemSubCategory` (`:276`), `Item` (`:314`), `ItemSupplier` (`:408`), `Batch` (`:446`), `SerialNumber` (`:480`)
> - `inventory_management/warehouse_management/models.py`: `Warehouse` (`:8`), `BinLocation` (`:65`)
> - `inventory_management/stock_adjustment/models.py`: `StockAdjustmentReason` (`:25`), `LOSS_REASONS`, `GAIN_REASONS`, `StockAdjustmentReasonAccount` (`:290`)
> - `inventory_management/urls.py` (Bulk upload prefixes registered *before* base prefixes; `item`, `item-category`, `item-subcategory`, `uom`, `uom-conversion`, `item-analytics`, `batch`, `serial`, `warehouse`, `bin-location`, `inventory-dashboard`)
> - `inventory_management/stock_adjustment/urls.py` (`reason-account` under `/api/inventory-management/adjustment/reason-account/`)
>
> **Intentional Backend Spellings/Contracts to Preserve (`20-DAY-PLAN.md` §2.4):**
> - `batch` (`item_search`), `item-subcategory` (API path vs frontend `item-sub-category` folder), bulk-upload prefixes registered before base routers (`uom/bulk`, `item-category/bulk`, `item-subcategory/bulk`, `item/bulk`), and `stock-adjustment-export` sibling prefix
>
> **Downstream Consumers:** Day 13 (`requisition-management`, RFQ/Quotation/CS vendor capabilities & items), Day 14 (`purchase-order`, `vendor-bill`, `opening-stock`, `manage-meterials-received` [GRN], `qc-inspection`, `debit-note`), Day 15 (`material-issue`, `stock-transfer`, `stock-adjustment`, `physical-count`, `stock-management`, `gl-reconciliation`), Day 16–17 (`sales` revenue/return accounts & `production` BOM/finished goods), Day 18–19 (`project` BOQ/budget & Construction/WIP capitalization)

---

## 1. Big Picture: What Day 12 Solves & How Masters Wire Supply Chain to the GL

Phase 3 (Days 10–11) established the General Ledger, Banking, and Financial Reports. **Day 12 builds every master-data catalog that Phase 4 (Procure-to-Pay), Phase 5 (Sales & Production), and Phase 6 (Projects & WIP) depend on** before a single requisition, PO, GRN, issue, invoice, or production order can execute:

1. **Unified Vendor Registry & Capability Graph (`vendor-types`, `vendors` — Arch B / A):** Replaces flat supplier lists with typed vendors (`VendorType` + dynamic `VendorTypeAttribute` schemas + `VendorTypeAssignment`), local-shop / foreign flags, and item/category sourcing capabilities (`VendorCapability`, optionally syncing to `ItemSupplier`).
2. **Dimensional Measurement & Formula Conversion Engine (`unit-of-measurement`, `uom-conversion` — Arch A):** Defines company UOMs and dynamic formula-based conversions (`UoMConversion`, `UomFormulaBuilder`, `formulaEvaluator.js` — e.g., rebar length/weight, cement bag/kg, timber CFT) so procurement, warehouse, and BOM can transact in different units accurately.
3. **GL-Wired Item Taxonomy & Enriched Item Master (`item-category`, `item-sub-category`, `item` — Arch A):** Connects physical materials directly to Day 10's Chart of Accounts (`inventory_account`, `cogs_account`, `adjustment_account`, `wip_account`, `direct_cost_account`, `sales_revenue_account`, `sales_return_account`) and valuation method (`WEIGHTED_AVG` / `FIFO` / etc.), with per-item valuation overrides, barcodes, HS codes, default tax codes, default warehouses, and linked suppliers.
4. **Traceability Registries (`serial`, `batch` — Arch B):** Tracks lot/expiry (`Batch`) and unit-level (`SerialNumber`) identities for regulated, high-value, or warranty-controlled inventory.
5. **Physical Topology & Variance GL Routing (`warehouse-management`, `adjustment-reason-accounts` — Arch A / B):** Organizes warehouses (optionally linked to a Project & Cost Center) and `BinLocation` slots alongside live inventory analytics (`WarehouseDashboardSection`, `GLReconciliationBanner`), and lets Finance override `ItemCategory.adjustment_account` per loss/gain reason (`THEFT`, `DAMAGE`, `EXPIRY`, `FOUND_STOCK`, etc.) so shrinkage and write-offs break out cleanly in the Trial Balance.

### View 1: Upstream Dependencies → Day 12 Masters → Downstream ERP

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–11)                       │
  │  • Day 1–3: Synced CompanyModelSnapShot, RBAC ('supplier', 'vendor-     │
  │             type', inventory feature keys) & MetadataBuilder utils/     │
  │  • Day 10:  Chart of Accounts (Inventory, COGS, Adjustment, WIP,        │
  │             Direct Cost, Sales Revenue/Return) & TaxCode                │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │         DAY 12: VENDOR MANAGEMENT & INVENTORY MASTERS (:4000)           │
  │                                                                         │
  │  [Vendors]           [Catalog & UOM]            [Topology & Routing]    │
  │  • VendorTypes &     • UOM & Formula Conv       • Warehouses & Bins     │
  │    Dynamic Attrs     • ItemCategory (GL + Val)  • Warehouse Dashboard   │
  │  • Vendors + Types   • ItemSubCategory          • Adjustment Reason     │
  │  • Capabilities <->  • Items (Flags, Clone,       GL Account Overrides  │
  │    ItemSupplier        Batch/Serial tracking)     (THEFT/DAMAGE/etc.)   │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Days 13–14: P2P  │      │ Day 15: Stock    │      │ Days 16–19: Ops     │
  │ • RFQ / Quote /  │      │ • Issue (WIP /   │      │ • Sales Revenue &   │
  │   CS / PO / Bill │      │   Direct / COGS) │      │   Returns Fallback  │
  │ • Opening, GRN,  │      │ • Transfer, Adj, │      │ • Production BOM &  │
  │   QC, Debit Note │      │   Count, GL Recon│      │   FG Valuation      │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: GL Account & Valuation Resolution Hierarchy

```text
  Item Transaction (GRN / Material Issue / Stock Adjustment / Sales Invoice)
    │
    ├── Valuation Method:
    │     Item.valuation_method_override ──(null)──► ItemCategory.valuation_method (default WEIGHTED_AVG)
    │
    ├── Stock Adjustment Gain/Loss Account:
    │     StockAdjustmentReasonAccount (active, company + reason_code)
    │       ──(missing/inactive)──► ItemCategory.adjustment_account
    │
    ├── Material Issue Debit Account:
    │     • Project + BOQ budgeted item ──► ItemCategory.wip_account (capitalized)
    │     • Project + non-budget item   ──► ItemCategory.direct_cost_account
    │     • Non-project issue           ──► ItemCategory.cogs_account
    │
    └── Sales Invoice / Return Credit-Contra:
          ItemCategory.sales_revenue_account / sales_return_account
            ──(blank)──► SalesAccountingConfig (Day 16)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Vendor Types (`vendor-types` — Arch B)

**Business Problem Solved:** Lets each company define extensible vendor classifications (e.g., Material Supplier, Subcontractor, Local Hardware Shop, Foreign OEM) with custom dynamic metadata fields (`VendorTypeAttribute`) without schema migrations.

- **ERP Backend (`TCL-NEXORA-ERP-API/supplier_management/`):**
  - Models: `VendorType` (`models.py:134`), `VendorTypeAttribute` (`models.py:193`).
  - Endpoints (`/api/vendor-management/vendor-types/`, permission resource `'vendor-type'`): `fetch-types/`, `dropdown/`, `{id}/get-type/`, `create-type/`, `{id}/update-type/`, `{id}/delete-type/`, `{id}/upsert-attribute/`, `{id}/delete-attribute/`, `{id}/get-vendor-type-history/`, `get-vendor-type-model-history/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/vendor-management/vendor-types/`):**
  - Arch B (`hasDetailsPage` omitted / modal-driven, `bulkUpload: false`): `page.jsx`, `VendorTypeAttributesModal.jsx`, `useVendorTypeTableConfig.js`, `detail.config.js`, `form.config.js`, `module.config.js` (reuses `vendorTypeApi` from `../vendors/utils/vendorApi.js`).
  - Guidance: `src/guidance/content/vendor/vendor-types.guide.js`. Tests: `vendorTypes.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Company-Scoped Writes (`withCompanyScope`)** | Create, update, delete, and history calls forward `?company_id=` so multi-company superusers never mutate the wrong tenant (`UserAccessServiceUtils.get_scoped_company()`). |
| 2 | **Dynamic Attribute Schema CRUD** | `VendorTypeAttributesModal` calls `upsert-attribute/` (create when no `attribute_id`, update when supplied) and `delete-attribute/`; invalid duplicate codes/missing labels surface backend `400` inline. |
| 3 | **RBAC & Cross-Module Company Dropdown** | Company options load via `VENDOR_COMPANIES_UTILS_URL` (`/api/system-manager/signatory-utils/engine/?static=true`) requiring only `IsAuthenticated`, avoiding cross-module RBAC `403`s from legacy accounting endpoints. |
| 4 | **Active Status Filtering & Delete Safety** | Filtering by `is_active` sends `is_active` query param; deleting a vendor type still assigned to vendors returns a clean protected error toast without corrupting `VendorTypeAssignment`. |

---

### Part 2 — Vendors (`vendors`, `vendors/[id]` — Arch A)

**Business Problem Solved:** Single source of truth for supplier master profiles (contact, bank/routing, TIN/BIN, local-shop vs foreign flags), typed attribute assignments (`VendorTypeAssignment`), and item/category sourcing tags (`VendorCapability`) used by RFQ/CS/PO screens.

- **ERP Backend (`TCL-NEXORA-ERP-API/supplier_management/`):**
  - Models: `Vendor` (`models.py:11`), `VendorTypeAssignment` (`models.py:232`), `VendorCapability` (`models.py:261`).
  - Endpoints (`/api/vendor-management/vendors/`, permission resource `'supplier'`): `fetch-vendors/`, `{id}/get-vendor/`, `create-vendor/`, `{id}/update-vendor/`, `{id}/delete-vendor/`, `dropdown/`, `{id}/assign-type/`, `{id}/remove-type/`, `{id}/capabilities/`, `{id}/add-capability/`, `{id}/update-capability/`, `{id}/remove-capability/`, `items-dropdown/`, `categories-dropdown/`, `capability-match/`, `{id}/get-vendor-history/`, `get-vendor-model-history/`.
  - Legacy compatibility routes also mounted at `/api/procurement/supplier/*` (`supplier_management/urls.py`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/vendor-management/vendors/`):**
  - Arch A (`bulkUpload: false`): `page.jsx`, `[id]/page.jsx` (`VendorTypesTab.jsx`, `VendorCapabilitiesTab.jsx`), `VendorModal.jsx`, `TypeAssignModal.jsx`, `Capsules.jsx`, `DynamicAttributesFields.jsx`, `vendorApi.js`, `helper.js`, 3 table-config hooks, 3 configs.
  - Guidance: `vendors.guide.js`, `vendors.detail.guide.js`. Tests: `vendors.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Multi-Filter Lookup Mapping** | `vendorCrudApi` maps `typeCode → type_code`, `isForeign → is_foreign`, `isActive → is_active`, `isLocalShop → is_local_shop`; `erp_vendor_type` filter loads from `vendorTypeApi.dropdown` (`_scopeKey: 'erp-vendor-types-dropdown'`). |
| 2 | **Dynamic Vendor Type Assignment (`TypeAssignModal` + `DynamicAttributesFields`)** | Assigning a `VendorType` renders that type's custom attribute inputs; removing an assignment sends `{ assignment_id }` to `remove-type/` and refreshes `VendorTypesTab`. |
| 3 | **Capability Tagging & `sync_to_item_supplier`** | Tagging an item or category creates a `VendorCapability`; when `sync_to_item_supplier` is set, the backend also mirrors it to `ItemSupplier` so Item detail's Linked Suppliers tab stays aligned. |
| 4 | **`capability-match/` Sourcing Support** | `vendorCrudApi.capabilityMatch(companyId, itemIds)` powers Day 13 procurement vendor matching by returning qualified vendors for requisition item IDs. |
| 5 | **Company Switching & Modal Hygiene** | Switching company in multi-company view scopes detail reads, edits, capabilities, and audit history to `?company_id=`; zero raw `<Modal>` form wrappers or unguarded `|| '—'` fallbacks. |

---

### Part 3 — Units of Measurement & Formula Conversions (`unit-of-measurement`, `uom-conversion` — Arch A)

**Business Problem Solved:** Standardizes item measurement units (PCS, KG, BAG, CFT, MT, LTR) and captures both simple multiplier and dynamic formula-based conversions (`UoMConversion`) across purchasing, storage, BOM, and site measurement units.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/`):**
  - Models: `UnitOfMeasure` (`models.py:13`), `ConversionType` (`:32`), `VariableType` (`:36`), `OperatorType` (`:44`), `AllowedFunctionType` (`:53`), `UoMConversion` (`:59`).
  - Routes (`inventory_management/urls.py`): `uom/bulk/*` (registered **before** `uom/*` to avoid `{pk}` 404 trap), `uom/*`, `uom-conversion/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `unit-of-measurement/`: Arch A, `bulkUpload: true`, `page.jsx`, `[id]/page.jsx`, `uomApi.js`, `useUomTableConfig.js`, 3 configs. Guidance: `unit-of-measurement.guide.js`, `unit-of-measurement.detail.guide.js`. Tests: `uom.test.js`.
  - `uom-conversion/`: Arch A, `page.jsx`, `[id]/page.jsx`, `CreateUomConversionModal.jsx`, `UomFormulaBuilder.jsx`, `formulaEvaluator.js`, `uomConversionApi.js`, `useUomConversionTableConfig.js`, 3 configs. Guidance: `uom-conversion.guide.js`, `uom-conversion.detail.guide.js`. Tests: `uomConversion.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Bulk Upload Prefix Ordering** | `uom/bulk/*` must stay registered before `uom/*` in Django `DefaultRouter` so bulk template/upload/validate calls never 404 as `pk="bulk"`. |
| 2 | **Formula Builder & Safe Client Preview (`formulaEvaluator.js`)** | `UomFormulaBuilder` restricts operators/variables/functions to the backend `ConversionType`/`VariableType`/`OperatorType`/`AllowedFunctionType` enums; invalid syntax or division by zero produces explicit validation feedback (no `eval()` security risk). |
| 3 | **Same-UOM & Duplicate Conversion Guard** | Converting a UOM to itself or duplicating an active `(from_uom, to_uom)` rule returns a backend `400` surfaced via `applyServerErrors`. |
| 4 | **Delete Protection** | Deleting a UOM referenced by active `Item`, `UoMConversion`, or transaction lines is blocked via `on_delete=PROTECT` and surfaced cleanly. |

---

### Part 4 — Item Categories & Sub-Categories (`item-category`, `item-sub-category` — Arch A)

**Business Problem Solved:** Defines the hierarchical classification of items, sets the default inventory valuation method, and holds every GL posting account binding used by receiving, issuing, adjustments, WIP capitalization, and sales revenue/returns.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/`):**
  - Models: `ValuationMethods` (`models.py:9`, default `"WEIGHTED_AVG"`), `ItemCategory` (`models.py:159` — self-referential `parent`, `inventory_account`, `cogs_account`, `adjustment_account`, `wip_account`, `direct_cost_account`, `sales_revenue_account`, `sales_return_account`), `ItemSubCategory` (`models.py:276`).
  - Routes: `item-category/bulk/*` before `item-category/*`; `item-subcategory/bulk/*` before `item-subcategory/*` (note API slug `item-subcategory` vs FE folder `item-sub-category`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `item-category/`: Arch A, `bulkUpload: true`, `CategoryAnalyticsStrip.jsx`, nested `Subcategories` & `Items` tabs on `[id]/page.jsx`. Guidance: `item-category.guide.js`, `item-category.detail.guide.js`. Tests: `itemCategory.test.js`.
  - `item-sub-category/`: Arch A, `bulkUpload: true`, nested `Associated Items` tab on `[id]/page.jsx`. Guidance: `item-sub-category.guide.js`, `item-sub-category.detail.guide.js`. Tests: `itemSubCategory.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **GL Account Wiring Integrity** | Each `ItemCategory` binds postable COA accounts (`inventory_account`, `cogs_account`, `adjustment_account`, `wip_account`, `direct_cost_account`, `sales_revenue_account`, `sales_return_account`); missing accounts surface explicitly when downstream GRN/Issue/Sales modules post. |
| 2 | **Parent Category Self-Cycle & Valuation Method** | Category cannot be its own parent; `valuation_method` defaults to `WEIGHTED_AVG` and filters cleanly via `erp_inv_valuation_method`. |
| 3 | **Bulk Upload & Nested Detail Tabs** | Both modules support Excel/CSV/JSON bulk upload (`bulkUpload: true`); nested tabs disable bulk upload and scope child lists strictly by `category_id` / `sub_category_id`. |
| 4 | **Protect Deletion with Children/Items** | Categories with subcategories or items, and subcategories with items, cannot be deleted (`PROTECT`). |

---

### Part 5 — Item Master & Linked Sub-Resources (`item`, `item/[id]` — Arch A)

**Business Problem Solved:** Central catalog for every stockable material, service, producible finished good, and tool/asset item — capturing SKU uniqueness, tracking flags (`is_batch_tracked`, `is_serial_tracked`), reorder thresholds, rich specs (barcode, brand, dimensions, HS code, default tax code, default warehouse), valuation override, cloning, and linked suppliers/UOMs/serials/batches.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/`):**
  - Models: `Item` (`models.py:314`, constraint `uniq_item_sku_per_company` on `['company', 'sku']`), `ItemSupplier` (`models.py:408`).
  - Routes: `item/bulk/*` before `item/*`; `item-analytics/*`; `item_search` handling in `manage_inventory/views/item_views.py:223-268`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/item/`):**
  - Arch A, `bulkUpload: true`, `listActions` includes `CLONE` (`CloneItemModal.jsx`), `extraPermissions: ['update']`.
  - Components: `CreateItemModal.jsx`, `CloneItemModal.jsx`, `ItemStockPanel.jsx`, `ItemSummarySection.jsx`, `ItemTypeTrackingFields.jsx`, `ItemSuppliersTab.jsx`, `ItemUomsTab.jsx`, `ItemUomConversionsTab.jsx`, `ItemSerialsTab.jsx`, `ItemBatchesTab.jsx`, `itemApi.js`, `useItemTableConfig.js`, `useItemSupplierTableConfig.js`.
  - Guidance: `item.guide.js`, `item.detail.guide.js`. Tests: `item.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Company-Unique SKU & Item Cloning (`CloneItemModal`)** | Duplicate `(company, sku)` returns `400`; cloning copies specs/defaults cleanly while forcing a new unique SKU and keeping stock/serial/batch balances empty. |
| 2 | **Item Type & Tracking Flags (`ItemTypeTrackingFields`)** | Flags (`is_stock_item`, `is_service`, `is_producible`, `is_tool`, `is_batch_tracked`, `is_serial_tracked`) control downstream eligibility (e.g., services skip warehouse receiving; batch/serial flags enforce tracking on GRN/Opening/Issue). |
| 3 | **Valuation Method Override Fallback** | `valuation_method_override` overrides the parent category when set; when `null`, item inherits `ItemCategory.valuation_method`. |
| 4 | **Detail View Multi-Tab Context** | `[id]/page.jsx` renders live `ItemStockPanel`, Linked Suppliers (`ItemSuppliersTab` — synced with Day 12 `VendorCapability`), UOMs, UOM Conversions, Serials, and Batches scoped strictly to `item_id`. |
| 5 | **Dependent Category → Subcategory & Filter Aliases** | Selecting a category resets/scopes `sub_category_id`; `guideFilterAliases` map `erp_inv_*` registry keys to backend query params (`category_id`, `sub_category_id`, `is_stock_item`, `is_service`, `is_producible`, `is_tool`). |

---

### Part 6 — Serial Numbers & Batches (`serial`, `batch` — Arch B)

**Business Problem Solved:** Provides standalone management and lookup registries for serialized units (`SerialNumber`) and lot/expiry batches (`Batch`) alongside the embedded tabs inside Item detail (`ItemSerialsTab`, `ItemBatchesTab`).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/`):**
  - Models: `Batch` (`models.py:446`), `SerialNumber` (`models.py:480`).
  - Routes: `/api/inventory-management/batch/*` (`fetch/`, `create/`, `update/`, `delete/`, `get-history/`, `get-model-history/`, `utils/`) and `/api/inventory-management/serial/*`.
  - Contract quirk to preserve: `batch` uses `item_search` (`20-DAY-PLAN.md` §2.4).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `serial/`: Arch B (`hasDetailsPage: false`), `filterKeys: ['erp_inv_item', 'erp_inv_serial_status']`. Guidance check: confirm whether `serial.guide.js` is needed (not yet present under `src/guidance/content/inventory/`). Tests: `serial.test.js`.
  - `batch/`: Arch B (`hasDetailsPage: false`), `filterKeys: ['erp_inv_item']`, `manufacture_date` capped with `maxDate: () => todayDhaka()`. Guidance check: confirm whether `batch.guide.js` is needed. Tests: `batch.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Immutable Identity Keys on Edit** | In both `batch/config/form.config.js` and `serial/config/form.config.js`, `company`, `item`, and `batch_number` (editDisabled: true) lock on edit so historical stock ledger links remain intact. |
| 2 | **Dhaka Date Rule (`todayDhaka()`)** | `manufacture_date` uses `maxDate: () => todayDhaka()` (never UTC `.toISOString().slice(0, 10)`); `expiry_date` earlier than `manufacture_date` must fail validation cleanly. |
| 3 | **Company Change Resets Item** | Switching `company` resets the dependent `item` dropdown (`resetOnChange: ['item']`); `initialOption` preserves the existing item label during edit without triggering extra network loops. |
| 4 | **Duplicate Serial / Batch & Tracking Eligibility** | Duplicate serials or batches for the same item/company return `400`; verify backend checks whether the selected item has `is_serial_tracked` / `is_batch_tracked` enabled. |

---

### Part 7 — Warehouses, Bin Locations & Adjustment Reason Accounts (`warehouse-management`, `adjustment-reason-accounts` — Arch A / B)

**Business Problem Solved:** Models physical storage topology (`Warehouse`, `BinLocation`) tied optionally to projects/cost centers, embeds a real-time inventory health dashboard, and configures per-reason GL routing overrides (`StockAdjustmentReasonAccount`) for stock shrinkage, theft, damage, expiry, and found stock.

- **ERP Backend (`TCL-NEXORA-ERP-API/`):**
  - `warehouse_management/models.py`: `Warehouse` (`:8`), `BinLocation` (`:65`); routes `/api/inventory-management/warehouse/*`, `/api/inventory-management/bin-location/*`, `/api/inventory-management/inventory-dashboard/*`.
  - `stock_adjustment/models.py`: `StockAdjustmentReason` (`:25` — 10 codes), `LOSS_REASONS` (`THEFT`, `DAMAGE`, `EXPIRY`, `SPOILAGE`, `SHRINKAGE`, `OBSOLESCENCE`), `GAIN_REASONS` (`FOUND_STOCK`), mixed (`COUNT_VARIANCE`, `REVALUATION`, `OTHER`), `StockAdjustmentReasonAccount` (`:290`).
  - Route (`stock_adjustment/urls.py`): `/api/inventory-management/adjustment/reason-account/` (`fetch/`, `create/`, `update/`, `delete/`, `utils/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `warehouse-management/`: Arch A (`page.jsx` + `[id]/page.jsx`) with embedded `WarehouseDashboardSection`, `GLReconciliationBanner`, `WarehouseDetailDashboard`, and `WarehouseBinLocationsSection` (`hasDetailsPage: false` modal-driven bin CRUD via `BinLocationDetailModal`). Guidance: `warehouse-management.guide.js`, `warehouse-management.detail.guide.js`. Tests: `warehouse.test.js`.
  - `adjustment-reason-accounts/`: Arch B (`hasDetailsPage: false`, `bulkUpload: false`, `headerActions: []`, `extraPermissions: ['create', 'update', 'delete']`, `includeHistory: false`). Guidance: `adjustment-reason-accounts.guide.js`. Tests: `reasonAccount.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Project & Cost Center Warehouse Scoping** | Site warehouses link to `project_id` and `cost_center_id`; `guideFilterAliases` map `erp_inv_warehouse_*` keys cleanly; deleting a warehouse with bins or stock ledger rows is blocked (`PROTECT`). |
| 2 | **Bin Location Nested CRUD** | `WarehouseBinLocationsSection` scopes bins by `warehouse_id` and runs View/Edit/Delete/History inside modal drawers without leaving `[id]/page.jsx`. |
| 3 | **Reason Account Override & Fallback Safety** | Active `(company, reason_code)` mapping replaces `ItemCategory.adjustment_account` on future stock adjustments; deleting or marking `is_active=false` falls back cleanly to the category account without affecting posted journals (`deleteMessage` states this clearly). |
| 4 | **Loss/Gain Direction Enforcement (Cross-Check for Day 15)** | Fixed `StockAdjustmentReason` codes split into `LOSS_REASONS` (outward only), `GAIN_REASONS` (`FOUND_STOCK`, inward only), and mixed reasons (`COUNT_VARIANCE`, `REVALUATION`, `OTHER`). |
| 5 | **Warehouse Dashboard & GL Recon Banner** | `WarehouseDashboardSection` & `GLReconciliationBanner` render cleanly in light/dark mode with zero NaN values or overflow, linking directly into Day 15 `gl-reconciliation`. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Vendors & Inventory Masters Smoke Flows (Target for New Playwright E2E Spec `tests/vendors-inventory-masters.spec.js`)

> **Authoring Notes from 2026-12-22 E2E Run:** Avoid bare `page.getByText('<Title>').first()` (hits hidden `<span class="topbar-submenu-pill-label">` overflow pills or desktop-hidden `PageTitle` `<h5>` elements with `d-md-none`). Scope locators inside `main` / `.page-content` or use visible roles (`tab`, `button`, `table`). If opening a raw `browser.newContext({ storageState: '.auth/user.json' })`, persist rotated `hrm_refresh` cookies in `afterAll` (or import `{ test, expect }` from `./helpers/session`).

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Vendor Types & Vendors (Arch B / A)** | Visit `/vendor-management/vendor-types` (verify list, open Create modal & close, open Attributes modal on first row if present) and `/vendor-management/vendors` (verify list, open `VendorModal` & close, click into first `[id]` detail view and switch `Types` and `Capabilities` tabs). | All `/api/vendor-management/*` and `signatory-utils/engine/?static=true` calls return `200`; zero `403`/`404`/`500` errors; no nested `<form>` elements or horizontal overflow. |
| **A2. UOM & Formula Conversions (Arch A)** | Visit `/inventory-management/unit-of-measurement` (list, bulk upload modal open/close, detail `[id]` if rows exist) and `/inventory-management/uom-conversion` (list, open `CreateUomConversionModal`, verify `UomFormulaBuilder` renders, close). | `uom/bulk/` endpoints resolve cleanly (`200`, never `{pk}` `404`); formula builder handles invalid syntax without uncaught page errors. |
| **A3. Item Category & Sub-Category (Arch A)** | Visit `/inventory-management/item-category` (verify analytics strip, list, bulk upload modal, detail `[id]` `Subcategories` & `Items` tabs) and `/inventory-management/item-sub-category` (list, detail `[id]` `Associated Items` tab). | GL accounts display cleanly; `erp_inv_valuation_method` filter works; zero `404`/`500`. |
| **A4. Item Master, Clone & Tracking Tabs (Arch A)** | Visit `/inventory-management/item` (list, filters, `CreateItemModal` & `CloneItemModal` open/close without submitting); open first `[id]` detail view and cycle through `Linked Suppliers`, `Units of Measurement`, `UOM Conversions`, `Serial Numbers`, and `Batches` tabs plus `ItemStockPanel`. | Zero `404`/`500`, zero React DOM nesting warnings, SKU/tracking fields render accurately. |
| **A5. Serial, Batch, Warehouse & Reason Accounts (Arch B / A)** | Visit `/inventory-management/serial` and `/inventory-management/batch` (list, open Create modal verifying `company` + `item` dependency, close). Visit `/inventory-management/warehouse-management` (verify dashboard charts & `GLReconciliationBanner`, open first `[id]` detail and `Bin Locations` tab). Visit `/inventory-management/adjustment-reason-accounts` (list & Edit modal open/close). | Zero NaN metrics in dashboard cards; `manufacture_date` respects `todayDhaka()`; dark mode & responsive (`768px`, `375px`) pass without horizontal overflow. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 12 Frontend Unit Tests (all 11 Vendor & Inventory Master suites + Architecture/Menu Guards)
npx vitest run `
  "src/app/(admin)/vendor-management/vendor-types/__tests__/vendorTypes.test.js" `
  "src/app/(admin)/vendor-management/vendors/__tests__/vendors.test.js" `
  "src/app/(admin)/inventory-management/unit-of-measurement/__tests__/uom.test.js" `
  "src/app/(admin)/inventory-management/uom-conversion/__tests__/uomConversion.test.js" `
  "src/app/(admin)/inventory-management/item-category/__tests__/itemCategory.test.js" `
  "src/app/(admin)/inventory-management/item-sub-category/__tests__/itemSubCategory.test.js" `
  "src/app/(admin)/inventory-management/item/__tests__/item.test.js" `
  "src/app/(admin)/inventory-management/serial/__tests__/serial.test.js" `
  "src/app/(admin)/inventory-management/batch/__tests__/batch.test.js" `
  "src/app/(admin)/inventory-management/warehouse-management/__tests__/warehouse.test.js" `
  "src/app/(admin)/inventory-management/adjustment-reason-accounts/__tests__/reasonAccount.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint `
  --dir "src/app/(admin)/vendor-management" `
  --dir "src/app/(admin)/inventory-management/unit-of-measurement" `
  --dir "src/app/(admin)/inventory-management/uom-conversion" `
  --dir "src/app/(admin)/inventory-management/item-category" `
  --dir "src/app/(admin)/inventory-management/item-sub-category" `
  --dir "src/app/(admin)/inventory-management/item" `
  --dir "src/app/(admin)/inventory-management/serial" `
  --dir "src/app/(admin)/inventory-management/batch" `
  --dir "src/app/(admin)/inventory-management/warehouse-management" `
  --dir "src/app/(admin)/inventory-management/adjustment-reason-accounts"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (once `tests/vendors-inventory-masters.spec.js` is added; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/vendors-inventory-masters.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 12 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-12-vendors-inventory-masters.md` created from `20-DAY-PLAN.md` and grounded in all 11 Day 12 frontend submodules (`TCL-HRM-SITE`), guidance files, unit test files, and ERP backend models/routers (`TCL-NEXORA-ERP-API`).
- **Carry-Forward Items Flagged from 2026-12-22 Repo Audit (Before Starting Day 12 Code Changes):**
  - Open CodeRabbit `minor` finding in `src/core/components/crud/CrudListPage.jsx:149-151` (`internalStatsOpen` fails to initialize from `defaultOpen` when `statsStrip` mounts lazily after initial render).
  - Unverified backend pagination check on `src/app/(admin)/accounting/payroll-accounting-config/utils/payrollMapApi.js:40,47` (`fetch-all/?page_size=200` has no caller-side pagination).
  - Missing guidance files check: verify whether `serial.guide.js` and `batch.guide.js` should be added under `src/guidance/content/inventory/`.
  - Playwright hygiene: `tests/vendors-inventory-masters.spec.js` should import `{ test, expect }` from `./helpers/session` and avoid hidden `.topbar-submenu-pill-label` / desktop-hidden `PageTitle` `<h5>` locators.
- **Stage 2 (Day 12 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/vendors-inventory-masters.spec.js`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit all 11 Vendor & Inventory Master submodules, fix P0/P1/P2 findings via TDD, run CodeRabbit, and add/run `tests/vendors-inventory-masters.spec.js`)

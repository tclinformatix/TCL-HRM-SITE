# Day 6 — Leave Management, Encashment, Signatory Layers, Leave Reports & Mess Fooding

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — `src/app/(admin)/leave-management/` & `src/app/(admin)/mess-fooding/`):**
> - **Leave Policy & Approval Routing:** `leave-policy` (List + `[id]` + `ApprovalWorkflowConfig`), `signatory-layers` (Company → Location → Policy Accordion + `[id]` + `BulkCreateSignatoryLayersModal`)
> - **Leave Balances & Carry Forward:** `leave-balance` (List + `[id]` with `LeavesTakenCard` + `BulkCarryForwardModal`)
> - **Leave Requests (Admin & Self-Service):** `employee-leave-management` (List + `[id]` + `LeaveAvailabilitySection`, `LeaveHistorySection`, `LeaveDocumentPreviewModal`, `LeaveSignatoryModal`, `ExportLeaveSummaryModal`, bulk actions), `my-leave-requests` (List + `[id]` + `LeaveBalanceTab`)
> - **Leave Encashment (Admin & Self-Service):** `employee-encashment` (List + `[id]`), `my-encashment-requests` (List + `[id]` + `EncashableSummaryBanner`)
> - **Leave Analytics & Reporting:** `leave-reports` (Arch C `ReportHubPage` — Register, Balance, Liability)
> - **Mess & Fooding Operations:** `mess-fooding-config` (Arch B List + Modals), `mess-fooding-management` (Arch A List + `[id]` Detail with `CollectionRecordsTab` [Bulk Excel/CSV/JSON Upload] + `DisbursementsTab`)
>
> **HRM Backend (`TCL-HRM-API` :8000):**
> - `service_leave_management/` (`models.py`, `urls.py`, `view/*`, `utils/leave_balance.py`, `reports/*`)
> - `mess_fooding/` (`models.py`, `urls.py`, `view/*`, `utlity_views/utility_views.py`)
>
> **Downstream Consumers:** Day 5 (`attendance` — approved leave marks `AttendanceStatus.ON_LEAVE`), Day 9 (`service_payroll` — unpaid leave deductions, approved encashment payouts, finalized mess fooding payroll deductions via `MessFoodingPayrollCollection`), Day 10 (`accounting` — `ERPVoucherReference(SOURCE_PAYROLL_ACCRUAL, payroll_run_id)`)

---

## 1. Big Picture: What Day 6 Solves & How It Connects Attendance to Payroll

Day 6 covers two employee-facing HR & welfare sub-systems that bridge **Day 5 Attendance** and **Day 9 Monthly Payroll**:

1. **Leave Lifecycle & Financial Liability (`service_leave_management`):**
   - Defines company leave policies (`CompanyLeavePolicy`: paid/unpaid, carry-forward caps, eligibility tenure, Earned Leave accrual vs Special Leave rules, and Line Manager / Department Lead / custom `CompanyLeaveSignatoryLayer` approval routing).
   - Tracks per-year `EmployeeLeaveBalance` (opening, earned accrual, running balance, year-end carry-forward, and `charged_days_snapshot` on `LeaveRequest`).
   - Drives multi-layer leave approvals (`employee-leave-management` + `my-leave-requests`) and ERP-signatory-backed leave encashment (`employee-encashment` + `my-encashment-requests`, pinned to `balance_year`), plus statutory Leave Register, Balance, and Liability reports (`leave-reports`).
2. **Site/Office Mess & Fooding Deduction Cycle (`mess_fooding`):**
   - Configures mess facilities per `Company` + `CompanyLocation` (`MessFooding`).
   - Tracks monthly pay-period meal sheets (`MessFoodingHeader`: `DRAFT → SUBMITTED → FINALIZED → COLLECTED`), individual employee meal charges (`MessFoodingDebited`, including Excel/CSV/JSON bulk upload), canteen disbursements (`MessFoodingCredited`), and exact payroll withholdings & arrears shortfalls (`MessFoodingPayrollCollection`) reconciled to ERP accrual vouchers.

### View 1: Upstream Dependencies → Day 6 Leave & Mess Fooding → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–5)                        │
  │  • Day 1–2: Auth JWT, RBAC Permissions & ERP Signatory Layers           │
  │  • Day 3–4: Company, CompanyLocation, Department, Employee Dossier,     │
  │             EmployeeReportingHierarchy (Line Manager / Dept Lead)       │
  │  • Day 5: Holiday Calendar, AttendanceRecord (date-off & on_leave sync) │
  │  • Day 9 Master: PayPeriod (required by MessFoodingHeader)              │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │               DAY 6: LEAVE MANAGEMENT & MESS FOODING                    │
  │                                                                         │
  │  [Leave Policies & Routing]   [Requests & Balances]   [Mess Fooding]    │
  │  • CompanyLeavePolicy         • EmployeeLeaveBalance  • MessFooding     │
  │  • CompanyLeaveSignatoryLayer • LeaveRequest + Docs     (Company/Loc)   │
  │  • ERP Signatory (Encashment) • LeaveRequestApproval  • MessFoodingHdr  │
  │  • Leave Reports (Arch C)     • EncashmentRequest       (Debits/Credits)│
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 5: Attendance│      │ Day 9: Payroll   │      │ Day 10: Accounting  │
  │ • Approved leave │      │ • Unpaid leave   │      │ • Payroll Accrual   │
  │   syncs on_leave │      │   deductions     │      │   GL Voucher via    │
  │   & links badge  │      │ • Encashment pay │      │   ERPVoucherRef     │
  │   on Attendance  │      │ • MessFooding    │      │ • Leave Liability   │
  │   Records        │      │   PayrollCollect │      │   Valuation Report  │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Leave Request, Encashment & Mess Fooding State Machines

```text
  [ LeaveRequest Lifecycle ]
  Pending ──► Line Manager / Dept Lead ──► Signatory Layers (1..N) ──► Approved / Rejected / Cancelled
                                                                          │
                   ├─► Deducts EmployeeLeaveBalance (charged_days_snapshot)
                   └─► Marks AttendanceRecord status = on_leave (mutable rows)

  [ EncashmentRequest Lifecycle (ERP Signatory Engine) ]
  Draft ──(submit)──► Pending Signatory Layers ──► Approved (pinned balance_year) ──► Paid in Day 9 Payroll

  [ MessFoodingHeader Lifecycle ]
  DRAFT ──(submit / bulk-submit)──► SUBMITTED ──(finalize / bulk-finalize)──► FINALIZED
                                                                                 │
                  (Day 9 Payroll Run posts MessFoodingPayrollCollection) ────────┘
                                                                                 ▼
                                                                             COLLECTED
                                                  (records withheld amount, shortfall & ERPVoucherReference)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Leave Policy (`leave-policy`, `leave-policy/[id]`)

**Business Problem Solved:** Defines each company's leave categories (Casual, Medical, Annual, Earned, Special), annual entitlement, carry-forward cap, paid/unpaid flag, holiday inclusion, eligibility tenure, encashment parameters, and first-signatory approval workflow toggles.

- **Backend (`TCL-HRM-API/service_leave_management/`):**
  - Model: `CompanyLeavePolicy` (`leave_type`, `leave_days_per_year`, `max_carry_forward_days`, `is_paid`, `include_holidays`, `allow_document_upload`, `allow_previous_date`, `include_earned_leave`, `is_special_leave`, `employee_eligibilty` [intentional backend spelling], `encashment_requests_per_year`, `encashment_policy`, `max_earned_leave_balance`, `is_department_lead_first_signatory`, `is_line_manager_first_signatory`, `skip_line_manager_if_in_signatory`, `skip_department_lead_if_in_signatory`, `is_active`).
  - ViewSet (`urls.py`): `leave-policies/` (`LeavePolicyViewSet`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/leave-policy/`):**
  - Arch A (`CrudListPage` + `[id]/page.jsx` + `ApprovalWorkflowConfig.jsx` + `CreateLeavePolicyModal` / `EditLeavePolicyModal` + `leavePolicyApi.js`).
  - Guidance: `src/guidance/content/leave/leave-policy.{guide,detail.guide}.js`
  - Unit tests: `leave-policy/__tests__/leavePolicy.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Earned vs Special Leave Exclusivity** | Setting both `include_earned_leave=True` and `is_special_leave=True` raises `400` (`Cannot set both earned leave and special leave together`). |
| 2 | **Single Active Earned / Special Policy per Company** | Creating a second active Earned Leave or Special Leave policy in the same company is rejected (`400`). |
| 3 | **Unique `(company, leave_type)`** | Duplicate leave type names within the same company return `400` and map via `applyServerErrors`. |
| 4 | **Intentional Field Spelling (`employee_eligibilty`)** | Frontend forms/payloads preserve the backend spelling `employee_eligibilty` (do not rename to `employee_eligibility`). |

---

### Part 2 — Leave Signatory Layers (`signatory-layers`, `signatory-layers/[id]`)

**Business Problem Solved:** Configures ordered approval chains (`CompanyLeaveSignatoryLayer`) per company, location, and leave policy—with a hierarchical drill-down (Company → Location → Policy Accordion) and bulk layer creation.

- **Backend (`TCL-HRM-API/service_leave_management/`):**
  - Model: `CompanyLeaveSignatoryLayer` (FK to `CompanyLeavePolicy`, ordered signatory levels per company/location).
  - ViewSet: `leave-signatory-layers/` (`LeaveSignatoryLayerViewSet`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/signatory-layers/`):**
  - Arch A/G (`page.jsx` with `SignatoryBreadcrumbNav`, `useCompanyTableConfig`, `useLocationTableConfig`, `PolicyLayersAccordion`, `AssignedSignatoriesCard`, `[id]/page.jsx`, `CreateSignatoryLayerModal`, `EditSignatoryLayerModal`, `BulkCreateSignatoryLayersModal`, `SignatoryListModal`).
  - Guidance: `src/guidance/content/leave/leave-signatory-layers.{guide,detail.guide}.js`
  - Unit tests: `signatory-layers/__tests__/signatoryLayers.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Unique Layer Ordering per Policy/Location** | Duplicate signatory order or duplicate employee on the same policy layer is rejected (`400`). |
| 2 | **Bulk Signatory Layer Creation** | `BulkCreateSignatoryLayersModal` assigns ordered layers across multiple policies/locations in one atomic call. |
| 3 | **Skip Flags Interaction** | When `skip_line_manager_if_in_signatory` or `skip_department_lead_if_in_signatory` is enabled on the policy, duplicate approval steps for the same person are collapsed automatically. |

---

### Part 3 — Leave Balance & Carry Forward (`leave-balance`, `leave-balance/[id]`)

**Business Problem Solved:** Tracks each employee's annual leave allocation, earned leave accrual, used days, carried-forward days, and remaining balance per policy—supporting manual adjustments, single carry-forward, and year-end bulk carry-forward.

- **Backend (`TCL-HRM-API/service_leave_management/`):**
  - Model: `EmployeeLeaveBalance` (`utils/leave_balance.py`; migrations `0033–0035` for earned leave recompute, scheduled accrual, and running balance).
  - ViewSet: `employee-leave-balances/` (`utils/`, `fetch/`, `<pk>/detail/`, `create/`, `<pk>/update/`, `<pk>/carry-forward/`, `bulk-carry-forward/`, `<pk>/history/`, `model-history/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/leave-balance/`):**
  - Arch A (`CrudListPage` + `[id]/page.jsx` with `LeavesTakenCard` & `useLeavesTakenTableConfig` + `CreateLeaveBalanceModal`, `EditLeaveBalanceModal`, `BulkCarryForwardModal` + `leaveBalanceApi.js`).
  - Guidance: `src/guidance/content/leave/leave-balance.{guide,detail.guide}.js`
  - Unit tests: `leave-balance/__tests__/leaveBalance.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Carry-Forward Cap Enforcement** | `carry-forward/` and `bulk-carry-forward/` clamp carried days to `min(unused_days, policy.max_carry_forward_days)` (and validate `carry_forward_balance <= max_carry_forward_days`). |
| 2 | **Special Leave Exclusion** | Special leave policies (`is_special_leave=True`) are excluded from bulk carry-forward runs. |
| 3 | **Leaves Taken Breakdown (`[id]`)** | Detail page displays `LeavesTakenCard` showing approved leave requests charged against that specific balance row. |

---

### Part 4 — Employee Leave Management & Self-Service Requests (`employee-leave-management`, `my-leave-requests`)

**Business Problem Solved:** Separates **HR/Approver Leave Management** (apply on behalf, preview charged days, inspect team availability & employee leave history, preview medical/supporting documents, approve/reject/override-approve/cancel, bulk actions, export summary) from **Employee Self-Service** (`my-leave-requests` with personal `LeaveBalanceTab`, live balance preview, apply/edit/cancel, export PDF).

- **Backend (`TCL-HRM-API/service_leave_management/`):**
  - Models: `LeaveRequest` (with `charged_days_snapshot`, `replacement_employee`, `return_date`, `created_by_hr`), `LeaveRequestDocuments`, `LeaveRequestApproval`.
  - ViewSets:
    - `leave-management/` (`utils/`, `eligible-leave-policies/`, `leave-policy-breakdown/`, `leave-request-preview/`, `fetch/`, `<pk>/detail/`, `<pk>/documents/<doc_id>/preview/`, `<pk>/leave-history/`, `<pk>/leave-availability/`, `create/`, `<pk>/update/`, `<pk>/cancel/`, `pending-approvals/`, `<pk>/approve/`, `<pk>/reject/`, `<pk>/override-approve/`, etc.)
    - `employee-leave-request/` (`utils/`, `leave-policy-breakdown/`, `leave-request-preview/`, `leave-balance/`, `fetch/`, `<pk>/detail/`, `create/`, `<pk>/update/`, `<pk>/cancel/`, `<pk>/export/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/`):**
  - `employee-leave-management/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `LeaveAvailabilitySection`, `LeaveHistorySection`, `CreateLeaveModal`, `EditLeaveModal`, `ExportLeaveSummaryModal`, `LeaveDocumentPreviewModal`, `LeaveSignatoryModal`, `bulkAction.config.jsx`).
  - `my-leave-requests/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `LeaveBalanceTab` + `CreateLeaveRequestModal`, `EditLeaveRequestModal`).
  - Guidance: `employee-leave-management.{guide,detail.guide}.js`, `my-leave-requests.{guide,detail.guide}.js`
  - Unit tests: `employee-leave-management/__tests__/leaveManagement.test.js`, `my-leave-requests/__tests__/myLeaveRequests.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Live Charged-Days Preview** | Selecting start/end dates calls `leave-request-preview/` respecting `policy.include_holidays`, showing exact chargeable days before submission and freezing `charged_days_snapshot` on approval. |
| 2 | **Past Date & Document Rules** | Dates earlier than today fail if `policy.allow_previous_date=False`; document upload UI respects `policy.allow_document_upload`. |
| 3 | **Sequential Signatory Turn & Override** | `pending-approvals/` surfaces only requests currently awaiting the logged-in approver's turn; `can_approve`/`can_reject`/`can_override_approve` backend flags control visible buttons. |
| 4 | **Attendance Sync on Approval / Cancellation** | Approving a leave request marks mutable `AttendanceRecord` days as `on_leave`; cancelling restores balance using `charged_days_snapshot`. |

---

### Part 5 — Leave Encashment: Admin & Self-Service (`employee-encashment`, `my-encashment-requests`)

**Business Problem Solved:** Allows eligible employees (or HR on their behalf) to encash unused Earned Leave days for monetary payout in Payroll, routed through the unified **ERP Signatory** engine (`0032_encashment_erp_signatory`) and pinned to a specific `balance_year` (`0036_encashment_balance_year`).

- **Backend (`TCL-HRM-API/service_leave_management/`):**
  - Model: `EncashmentRequest` (`total_amount_encashed`, `balance_year`, ERP Signatory state).
  - ViewSets: `leave-encashment-management/` (`utils/`, `fetch/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/cancel/`, `<pk>/submit/`, `<pk>/history/`, `model-history/`) and `leave-encashment-requests/` (`utils/`, `fetch/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/cancel/`, `<pk>/submit/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/`):**
  - `employee-encashment/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `CreateHREncashmentModal`, `EditHREncashmentModal` + `hrEncashmentApi.js`).
  - `my-encashment-requests/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `EncashableSummaryBanner` + `CreateEncashmentRequestModal`, `EditEncashmentRequestModal` + `employeeEncashmentApi.js`).
  - Guidance: `hr-encashment.{guide,detail.guide}.js`, `employee-encashment.{guide,detail.guide}.js`
  - Unit tests: `employee-encashment/__tests__/hrEncashment.test.js`, `my-encashment-requests/__tests__/myEncashmentRequests.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Yearly Request Cap & Encashable Ceiling** | Exceeding `policy.encashment_requests_per_year` or requesting more days than the employee's encashable earned leave balance returns `400`. |
| 2 | **Balance Year Pinning** | Encashment deducts from the exact `balance_year` on the request so cross-year approvals never mis-charge the wrong year's balance. |
| 3 | **Draft → Submit → ERP Signatory Approval** | Only `DRAFT` requests can be edited or submitted (`submit/`); once submitted, ERP Signatory layers govern approval/rejection. |

---

### Part 6 — Leave Reports Hub (`leave-reports`)

**Business Problem Solved:** Provides filterable, exportable (JSON Preview, PDF, Excel) statutory and financial leave reports aligned with `hr_reports` catalogue conventions.

- **Backend (`TCL-HRM-API/service_leave_management/reports/`):**
  - Catalogue: `reports/leave-reports/catalogue/list/`, `catalogue/utils/`.
  - 3 Report ViewSets (`REPORT_VIEWSETS` in `service_leave_management/reports/urls.py`):
    1. `leave-register` (`LeaveRegisterReportViewSet`)
    2. `leave-balance` (`LeaveBalanceReportViewSet`)
    3. `leave-liability` (`LeaveLiabilityReportViewSet`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/leave-management/leave-reports/`):**
  - Arch C (`ReportHubPage` + `LEAVE_REPORTS_CONFIG` + `leaveReportApi.js`).
  - Guidance: `src/guidance/content/leave/leave-reports.guide.js`
  - Unit tests: `leave-reports/__tests__/leaveReports.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Registry ↔ Route Parity** | All 3 slugs (`leave-register`, `leave-balance`, `leave-liability`) resolve `<slug>/preview/`, `<slug>/pdf/`, `<slug>/excel/` without 404s. |
| 2 | **Leave Liability Valuation** | `leave-liability` computes financial exposure using employee compensation + encashable/remaining balances scoped by permitted companies/locations. |

---

### Part 7 — Mess Fooding Config & Management (`mess-fooding-config`, `mess-fooding-management`)

**Business Problem Solved:** Manages site/office mess & canteen operations per `(company, location)` and `PayPeriod`—separating setup (`mess-fooding-config`) from monthly period sheets (`mess-fooding-management`), individual employee meal charges (`CollectionRecordsTab` + Bulk Excel/CSV/JSON Upload), canteen disbursements (`DisbursementsTab`), and payroll collection/voucher reconciliation (`MessFoodingPayrollCollection`).

- **Backend (`TCL-HRM-API/mess_fooding/`):**
  - Models: `MessFooding` (`company`, `location`), `MessFoodingHeader` (`DRAFT` | `SUBMITTED` | `FINALIZED` | `COLLECTED`, FK to `MessFooding` & `PayPeriod`), `MessFoodingDebited` (employee meal charges), `MessFoodingCredited` (disbursements), `MessFoodingPayrollCollection` (actual payroll withheld `amount`, `shortfall`, natural key to `ERPVoucherReference(SOURCE_PAYROLL_ACCRUAL, payroll_run_id)`).
  - ViewSets (`urls.py`):
    - `mess-fooding/` (`list/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
    - `mess-fooding-header/` (`list/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/submit/`, `bulk-submit/`, `<pk>/finalize/`, `bulk-finalize/`, `export-pdf/`, `<pk>/history/`, `model-history/`)
    - `mess-fooding-debited/` + `mess-fooding-debited/bulk/` (Enterprise bulk upload: `options/`, `template/{excel,csv,json}/`, `upload/{excel,csv,json}/`, `commit/`, `cancel/`, `export-excel/`, `summary/`)
    - `mess-fooding-credited/` (disbursements CRUD + history)
    - `mess-fooding-util/` (`MessFoodingUtlityViewset` — note intentional `utlity_views` package spelling)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/mess-fooding/`):**
  - `mess-fooding-config/` (Arch B: `CrudListPage` + `CreateMessFoodingModal`, `EditMessFoodingModal` + `messFoodingApi.js`)
  - `mess-fooding-management/` (Arch A: `CrudListPage` + `[id]/page.jsx` with `CollectionRecordsTab` [`CreateMessFoodingDebitedModal`, `EditMessFoodingDebitedModal`, Enterprise Bulk Upload] + `DisbursementsTab` [`MessFoodingDisbursementModal`], `bulkAction.config.jsx`, `messFoodingManagementApi.js`, `messFoodingCollectionApi.js`, `messFoodingDisbursementApi.js`).
  - Guidance: `src/guidance/content/mess-fooding/mess-fooding-config.guide.js`, `mess-fooding-management.{guide,detail.guide}.js`
  - Unit tests: `mess-fooding-config/__tests__/messFoodingConfig.test.js`, `mess-fooding-management/__tests__/messFoodingManagement.test.js`, `mess-fooding-management/tabs/disbursements/__tests__/MessFoodingDisbursementModal.test.jsx`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Header State Machine (`DRAFT → SUBMITTED → FINALIZED → COLLECTED`)** | Only `DRAFT` headers allow adding/editing/deleting `MessFoodingDebited` rows or `submit/`; `FINALIZED` locks the sheet for Day 9 Payroll pickup; Payroll transitions it to `COLLECTED`. |
| 2 | **Bulk Submit & Bulk Finalize** | `bulk-submit/` and `bulk-finalize/` validate per-row eligibility and return structured success/failure summaries without corrupting invalid rows. |
| 3 | **Bulk Upload (`mess-fooding-debited/bulk/`)** | Supports Excel/CSV/JSON template download, staged upload, row validation error report, and commit/cancel flow. |
| 4 | **Payroll Withholding vs Sheet Shortfall** | `MessFoodingPayrollCollection` stores both charged amount and actual withheld `amount` plus `shortfall` (when net salary cannot cover the full mess deduction) and links to `ERPVoucherReference` without duplicating voucher state. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Leave Policies, Signatory Layers, Balances & Reports

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Leave Policy** | Open `/leave-management/leave-policy` → open Create modal → open `[id]` detail view and inspect `ApprovalWorkflowConfig`. | `GET /api/service_leave_management/leave-policies/fetch/` returns `200`; Earned + Special mutual exclusivity validation fires cleanly; guidance opens without overflow. |
| **A2. Signatory Layers** | Open `/leave-management/signatory-layers` → drill Company → Location → Policy Accordion → open Bulk Create modal & `[id]` detail. | Breadcrumb navigation & accordion expand cleanly; `leave-signatory-layers/` returns `200`; zero nested `<form>` errors. |
| **A3. Leave Balance** | Open `/leave-management/leave-balance` → open Create / Bulk Carry Forward modals → click a balance row to open `[id]` (`LeavesTakenCard`). | `employee-leave-balances/fetch/` and `<id>/detail/` return `200`; `LeavesTakenCard` renders linked approved leaves. |
| **A4. Leave Reports Hub** | Open `/leave-management/leave-reports` → test `leave-register`, `leave-balance`, `leave-liability` Preview, PDF, and Excel. | Catalogue loads all 3 reports; Preview renders JSON sections; PDF/Excel return `200`. |

---

### Suite B — Leave Requests, Encashment & Mess Fooding

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Employee Leave Management & My Leave Requests** | Open `/leave-management/employee-leave-management` and `/leave-management/my-leave-requests` → test Create modal (`leave-request-preview/`), `LeaveBalanceTab`, `[id]` detail (`LeaveAvailabilitySection`, `LeaveHistorySection`, `LeaveSignatoryModal`, document preview). | All `fetch/`, `utils/`, `detail/`, `leave-request-preview/` calls return `200`; `can_*` flags gate Approve/Reject/Override/Cancel actions accurately. |
| **B2. Employee & My Encashment** | Open `/leave-management/employee-encashment` and `/leave-management/my-encashment-requests` → verify `EncashableSummaryBanner`, Create modal, and `[id]` ERP Signatory detail view. | `leave-encashment-management/fetch/` and `leave-encashment-requests/fetch/` return `200`; Draft → Submit transitions cleanly. |
| **B3. Mess Fooding Config & Management** | Open `/mess-fooding/mess-fooding-config` and `/mess-fooding/mess-fooding-management` → open Create Header modal → open `[id]` detail → switch between `CollectionRecordsTab` (including Bulk Upload modal) and `DisbursementsTab`. | `mess-fooding/list/`, `mess-fooding-header/list/`, `mess-fooding-debited/list/`, and `mess-fooding-credited/list/` return `200`; header status controls edit/submit/finalize visibility. |

---

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 6 Frontend Unit Tests (all 8 leave-management + 2 mess-fooding modules + Day 6 TDD Fixes + Guards)
npx vitest run "src/app/(admin)/leave-management/" "src/app/(admin)/mess-fooding/" src/__tests__/day06LeaveMessFixes.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/leave-management" --dir "src/app/(admin)/mess-fooding" --file "src/__tests__/day06LeaveMessFixes.test.jsx"

# 3. CodeRabbit CLI Review (baseline + follow-up on any Day 6 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs (all 8 leave specs + mess-fooding spec)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/leave-policy.spec.js tests/leave-signatory-layers.spec.js tests/leave-balance.spec.js tests/leave-employee-leave-management.spec.js tests/leave-my-leave-requests.spec.js tests/leave-employee-encashment.spec.js tests/leave-my-encashment-requests.spec.js tests/leave-reports.spec.js tests/mess-fooding.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 6 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Unit Tests (`leave-management/` + `mess-fooding/` + `day06LeaveMessFixes` + guards):** ✅ **397/397 passed** (14 test files)
- **TypeScript (`tsc --noEmit`) & ESLint (`leave-management/`, `mess-fooding/`, `day06LeaveMessFixes.test.jsx`):** ✅ **0 errors, 0 warnings**
- **CodeRabbit CLI Review & TDD Fixes:**
  - **Baseline Reviews (`57` files reviewed total):**
    - `leave-management` (`--committed --base-commit 5852d7c94 --dir "src/app/(admin)/leave-management"`, 19 files): **0 confirmed findings**, **8 unverified findings** triaged (**2 real issues fixed**, **6 refuted** against `createCrudApi` / `UniversalSearchableDropdown`).
    - `mess-fooding` (`--committed --base-commit d715c768e --dir "src/app/(admin)/mess-fooding"`, 38 files): **0 confirmed findings**, **9 unverified findings** triaged (**1 real hardening fix**, **8 refuted** against `CrudListPage`, `CrudTabTable`, `useCrudTab`, `createCrudApi`).
  - **Day 6 Fixes (verified via Red → Green TDD in `src/__tests__/day06LeaveMessFixes.test.jsx` — 6/6 passed):**
    - `leave-balance/config/detail.config.js` & `leave-policy/config/detail.config.js`: Preserve explicit unit formatting for carry-forward display — rendering `%` / `% of unused days` when `max_carry_forward_percentage` is provided and `<n> days` when `max_carry_forward_days` is provided, avoiding `—` on day-based serializers.
    - `leave-policy/modals/EditLeavePolicyModal.jsx`: Require `record.max_carry_forward_percentage !== undefined` alongside `is_department_lead_first_signatory !== undefined` before skipping `leavePolicyApi.getById(recordId)`, preventing silent overwrite to `0` on partial records while strictly preserving percentage unit semantics (never loading `max_carry_forward_days` into the percentage field).
    - `mess-fooding-management/utils/messFoodingManagementApi.js`: Raised `fetchHeaderTotals` list lookup `page_size` from `1` to `20` and removed the unsafe `|| rows[0]` fallback so only an exact `pk`/`id` match enriches header financial totals.
  - **Follow-up Verification Reviews:** Initial `--uncommitted --include-untracked` review flagged 1 `major` unit-mixing catch on `EditLeavePolicyModal.jsx:84`, fixed via TDD and re-verified with `--uncommitted --dir "src/app/(admin)/leave-management"` (**0 findings**, `status: review_completed`).
- **Playwright E2E (`Desktop-1920x1080` with fresh auth setup — 30/30 passed in 3.1m):**
  - **Spec Modernization (`tests/leave-balance.spec.js`, `tests/leave-employee-encashment.spec.js`, `tests/leave-employee-leave-management.spec.js`, `tests/leave-policy.spec.js`):** Scoped table search selectors to `input.table-search-input` (avoiding Topbar Quick Page Finder collisions) and scoped `Leave Requests` heading check to `visible=true` (avoiding the hidden Topbar submenu measurement clone).
  - **All 9 Day 6 Specs Passed (29/29 domain + hygiene tests + 1/1 auth setup):**
    - `tests/leave-policy.spec.js`: ✅ **3/3** (re-verified post-final fix)
    - `tests/leave-signatory-layers.spec.js`: ✅ **4/4**
    - `tests/leave-balance.spec.js`: ✅ **2/2**
    - `tests/leave-employee-leave-management.spec.js`: ✅ **5/5**
    - `tests/leave-my-leave-requests.spec.js`: ✅ **2/2**
    - `tests/leave-employee-encashment.spec.js`: ✅ **2/2**
    - `tests/leave-my-encashment-requests.spec.js`: ✅ **2/2**
    - `tests/leave-reports.spec.js`: ✅ **2/2**
    - `tests/mess-fooding.spec.js`: ✅ **7/7**
  - Strict Hygiene Gates across all 9 specs: **0 page errors, 0 API errors, 0 React DOM warnings**.
- **Ship Status:** ✅ **Day 6 Complete & Ready to Ship** (Next: Day 7 — `Salary, Appraisal & Investment`)

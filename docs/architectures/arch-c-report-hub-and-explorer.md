# Architecture C — Report Hub & Interactive Explorer

> **Use When:** A screen serves an analytical report catalogue (cards → dynamic filters → section-spec preview → PDF / Excel export) OR an interactive drill-down report explorer (such as General Ledger drill-down, Inventory Valuation/Ageing explorers, or AI Analytics reports).
>
> **Core `@/core` Engines:** `ReportHubPage`, `ReportExplorerFrame`, `defineReportConfig`, `createReportApi`, `buildReportQuery`, `KpiStrip`, `openPdfPreview`, `downloadBlob`.

---

## 1. When to Choose Architecture C vs Adjacent Architectures

| Compare Against | Choose **Arch C** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A / Arch B (CRUD Lists)** | The screen is read-only analytical reporting driven by backend `report_engine` (`/catalogue/list/`, `/catalogue/utils/`, `/[slug]/preview/`, PDF/Excel exports) or a financial/inventory drill-down explorer. | Users create, edit, delete, or run approval workflows on transactional records (**Arch A**, **B**, or **D**). |
| **Arch H (Interactive Workbench)** | The primary output is filtered tabular/summary reporting, ledger drill-down, and PDF/Excel export using `ReportHubPage` / `ReportExplorerFrame`. | The user performs multi-step operational mutations on a custom canvas (e.g., allocating AR receipts, editing Gantt schedules, calibrating cheque coordinates — **Arch H**). |

---

## 2. Core Building Blocks & Data Flow

Architecture C supports **two complementary layers**:

```text
LAYER 1: STANDARD REPORT HUB (90% of Report Modules — ~10-line page.jsx)
┌─────────────────────────────────────────────────────────────────────────┐
│ defineReportConfig(FEATURE_KEYS.X, { apiBasePath, catalogueBlurb, ... })│
│   • Inherits isHrm from featuresRegistry.js                             │
│     - HRM (isHrm: true)  ──► BaseURL (:8000) + companyNameKey='name'    │
│     - ERP (isHrm: false) ──► ERP_BASE_URL (:4000) + 'company_name'      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ <ReportHubPage config={CONFIG} reportApi={api} />                       │
│   ├─ GET /catalogue/list/   ──► Dynamic Report Cards (with reportFilter)│
│   ├─ GET /catalogue/utils/  ──► Company + Dependent Filters             │
│   ├─ GET /[slug]/preview/   ──► On-Screen Section-Spec Preview          │
│   ├─ PDF Button             ──► POST /api/pdf-preview -> 303 Secure Tab │
│   └─ Excel Button           ──► Authenticated .blob() -> downloadBlob() │
└─────────────────────────────────────────────────────────────────────────┘

LAYER 2: INTERACTIVE DRILL-DOWN EXPLORERS (e.g., General Ledger, Ageing)
┌─────────────────────────────────────────────────────────────────────────┐
│ <ReportExplorerFrame                                                    │
│   backUrl="..."  title="..."  badge="..."                               │
│   onRefresh / onExportPdf / onExportExcel                               │
│   filters={...}  activeFilterCount={n}  onResetFilters={...}            │
│   kpis={[...]}   loading={isLoading}    error={error}  empty={isEmpty}  │
│ >                                                                       │
│   { /* Interactive ledger table, drill-down links, VoucherLinks */ }    │
│ </ReportExplorerFrame>                                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Standard Folder Structure

### Standard Report Hub (Ultra-Lean 3-File Pattern)
```text
src/app/(admin)/<domain>/<domain>-reports/
├── config/
│   └── module.config.js           # defineReportConfig(FEATURE_KEYS.X, { ... })
├── utils/
│   └── <domain>ReportApi.js       # createReportApi('/api/<domain>/reports', { baseUrl })
├── page.jsx                       # ~8–15 lines rendering <ReportHubPage />
└── __tests__/
    └── <domain>Reports.test.js    # testReportHubConfig(CONFIG, reportApi, { isHrm })
```

### Report Hub With Interactive Explorers (e.g., Accounting / Inventory)
```text
src/app/(admin)/accounting/accounting-reports/
├── config/
│   └── module.config.js           # Includes interactiveGroup descriptor
├── utils/
│   └── accountingReportApi.js
├── page.jsx                       # <ReportHubPage /> showing catalogue + interactive cards
├── explorer/
│   └── [slug]/page.jsx            # Uses <ReportExplorerFrame /> + TanStack useQuery
├── general-ledger/
│   └── [accountId]/page.jsx       # Uses <ReportExplorerFrame /> + VoucherLink drill-down
└── __tests__/
    └── accountingReports.test.js
```

---

## 4. Canonical Implementation Blueprint

### 4.1 `config/module.config.js`
```javascript
import { defineReportConfig, FEATURE_KEYS } from '@/core';

export const PROCUREMENT_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.PROCUREMENT_REPORTS,
  {
    apiBasePath: '/api/procurement/reports',
    catalogueBlurb: 'Generate purchase registers, supplier summaries, and pending PO reports.',
    dependentFilterKeys: ['supplier', 'project'],
    guideId: 'procurement-reports',
  }
);
```

### 4.2 `utils/procurementReportApi.js`
```javascript
import { createReportApi } from '@/core';
import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { PROCUREMENT_REPORTS_CONFIG } from '../config/module.config';

export const procurementReportApi = createReportApi(
  PROCUREMENT_REPORTS_CONFIG.apiBasePath,
  { baseUrl: ERP_BASE_URL }
);
```
> **Shortcut:** If your report hub needs no custom endpoints beyond standard catalogue/preview/PDF/Excel, you can even omit `reportApi` completely and let `ReportHubPage` auto-build `createReportApi(config.apiBasePath, { baseUrl })` using `config.isHrm`!

### 4.3 `page.jsx`
```jsx
'use client';

import { ReportHubPage } from '@/core';
import { PROCUREMENT_REPORTS_CONFIG } from './config/module.config';
import { procurementReportApi } from './utils/procurementReportApi';

export default function ProcurementReportsPage() {
  return (
    <ReportHubPage
      config={PROCUREMENT_REPORTS_CONFIG}
      reportApi={procurementReportApi}
    />
  );
}
```

---

## 5. Working With Architecture C — Based on Situations

### Situation 1: Splitting One Backend Report Catalogue Across Two Menus
- **Example:** `project-reports` (Operational) and `project-financial-reports` (Financial) share the exact same backend `/api/project-management/reports/catalogue/list/` endpoint.
- **How to Handle:** Pass a **`reportFilter`** predicate in `defineReportConfig` (or `<ReportHubPage reportFilter={...} />`):
  ```javascript
  export const PROJECT_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.PROJECT_REPORTS, {
    apiBasePath: '/api/project-management/reports',
    reportFilter: (report) => !report.financial,
  });
  ```
  The financial hub uses `reportFilter: (report) => Boolean(report.financial)` with its own `FEATURE_KEYS.PROJECT_FINANCIAL_REPORTS` RBAC gate.

### Situation 2: Dependent Report Filters (Company → Project → Warehouse / Account)
- **Problem:** Changing the company or project filter inside a report must refetch downstream dropdown options from `/catalogue/utils/`.
- **How to Handle:** Declare **`dependentFilterKeys: ['project', 'warehouse']`** in `defineReportConfig`. `ReportHub` automatically passes those values when calling `/catalogue/utils/` and resets stale child selections.

### Situation 3: Adding Interactive Drill-Down Explorers Next to Standard Reports
- **Example:** `accounting-reports` shows both standard PDF/Excel financial statements AND clickable interactive explorer cards (Trial Balance Explorer, General Ledger Drill-Down); `inventory-reports` adds 3 interactive explorers (Stock Ageing, Valuation, Movement).
- **How to Handle:**
  1. Pass `interactiveGroup` in `defineReportConfig` (or `<ReportHubPage interactiveGroup={...} />`) to render interactive explorer cards inside the hub catalogue.
  2. Build each explorer page using **`<ReportExplorerFrame />`** + TanStack `useQuery` + `erpHttp` (or `http` for HRM).
  3. Inside accounting/financial explorers, always render journal voucher references with **`<VoucherLink />`** from `@/core` so users can drill straight into `/accounting/voucher-details/[entryId]`.

### Situation 4: Secure PDF Preview & Excel Blob Downloads
- **Problem:** Opening a PDF in a new browser tab cannot send an `Authorization: Bearer` header, and putting a JWT in the URL leaks credentials.
- **How to Handle:**
  - `ReportHubPage` handles this automatically via `/api/pdf-preview` (`POST` → `303` with `HttpOnly; SameSite=Strict; Max-Age=300` cookie → inline PDF `GET`) and `downloadBlob` for Excel.
  - Inside custom **`ReportExplorerFrame`** pages, wire `onExportPdf` with `openPdfPreview({ path, query })` and `onExportExcel` with `erpHttp.blob(...)` + `downloadBlob(blob, filename)` from `@/core`.

### Situation 5: HRM vs ERP Company Field Difference (`name` vs `company_name`)
- **Problem:** HRM `/catalogue/utils/` returns companies with `{ id, name }`, while ERP returns `{ id, company_name }`.
- **How to Handle:** Do **NOT** hardcode `companyNameKey` unless a backend endpoint breaks convention. Registering the feature in `HRM_FEATURES` vs `ERP_FEATURES` lets `ReportHubPage` automatically set `companyNameKey = config.isHrm ? 'name' : 'company_name'` AND pick `BaseURL` vs `ERP_BASE_URL`.

### Situation 6: Report Hub Embedded Inside an Analytics/AI Multi-View Page
- **Example:** `planning-forecasting/analytics` renders both a `ReportsView` (powered by `ReportHubPage` / `ReportExplorerFrame`) and an `AiView`.
- **How to Handle:** Wrap the explorer view in `ReportExplorerFrame` with `ModuleGuard` RBAC gating on the page, and use TanStack `useQuery` (never manual `useEffect` + `fetch()`) for all preview/explorer calls.

---

## 6. Real Production Examples in This Codebase

- **Split Shared Catalogue (`reportFilter`):** `src/app/(admin)/project-management/project-reports/` & `project-financial-reports/`
- **Report Hub + Interactive Explorers + GL Drill-Down:** `src/app/(admin)/accounting/accounting-reports/`
- **Report Hub + 3 Inventory Explorers:** `src/app/(admin)/inventory-management/inventory-reports/`
- **Standard Lean ERP Report Hubs:** `requisition-reports/`, `procurement-reports/`, `sales-reports/`, `production-reports/`
- **Analytics + AI Combined View:** `src/app/(admin)/planning-forecasting/analytics/`
- **HRM Report Hubs:** `employees/employee-reports/`, `attendance/attendance-reports/`, `leave-management/leave-reports/`, `payroll/payroll-reports/`, `salary/salary-advance-reports/`

---

## 7. Automated Compliance Guard Rules & Testing

- **TestKit Contract Test:** Every Arch C module should run `testReportHubConfig(CONFIG, reportApi, { isHrm: false, sampleSlug: '...' })` from `@/__tests__/testKit/` to verify feature registration, service base URL (`BaseURL` vs `ERP_BASE_URL`), `companyNameKey`, and API methods.
- **Guard Rules (`arch: 'C'`):**
  - Must reference `ReportHubPage`, `ReportExplorerFrame`, or `defineReportConfig` from `@/core`.
  - Zero raw `fetch()` calls (use `createReportApi`, `erpHttp`, or `http`).
  - Zero raw `<Modal>` or redundant `<Suspense>` wrappers in `page.jsx`.
  - Never hardcode `isHrm: false` in `module.config.js` — let `ERP_FEATURES` supply it.

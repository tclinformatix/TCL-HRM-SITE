# Architecture F — Company-Singleton Configuration

> **Use When:** Each company owns **at most one** settings / policy / GL-account-mapping configuration record (e.g., Sales Configuration, Production Configuration, Procurement Accounting Config, Payroll Accounting Config, Attendance Settings, Payroll Settings).
>
> **Core `@/core` Engines:** `CrudConfigPage`, `useCrudConfig`, `configHelpers` (`SENTINEL_UNCONFIGURED_ID`, `detectSentinelPlaceholder`, `stripSentinelRecords`, `unwrapConfigRecord`, `buildConfigLookupOptions`).

---

## 1. When to Choose Architecture F vs Adjacent Architectures

| Compare Against | Choose **Arch F** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch B (Master Data / Quick View)** | There is strictly **1 configuration record per company** (`GET /config/?company=X` returns a single object or `404` when uninitialized), edited in place via a View/Edit toggle card. | Each company has a table of **multiple** rows with pagination & search (**Arch B**). |
| **Arch E (Workspace Hub)** | The entire page is 1 company singleton (optionally with 1–2 extra mapping tabs via `extraTabs`). *(Arch F can ALSO be embedded inside an Arch E hub with `embedded={true}`!)* | The page coordinates 3+ distinct multi-feature operational modules under one menu (**Arch E**). |

---

## 2. Core Building Blocks & Data Flow

```text
                       CrudConfigPage (Standalone OR embedded={true})
┌─────────────────────────────────────────────────────────────────────────┐
│ useCrudConfig({ config, api, formConfig, ... })                         │
│  1. RBAC: useFeaturePermissions (can.view / create / update / delete /  │
│     auditView / auditViewModel)                                         │
│  2. Company Scope: useCompanySolver (URL-synced) OR controlled prop     │
│     when embedded={true} inside Arch E                                  │
│  3. Parallel TanStack Queries:                                          │
│     ├─ Config Singleton (getConfig/fetch/get) ─► 404/400 => null (Init!)│
│     ├─ Lookups (lookups/getLookups/getUtils)  ─► Scans for id: "-1"!    │
│     └─ Optional Readiness Status (getConfigStatus)                      │
│  4. RHF + @/core zodResolver + guarded syncedKeyRef reset               │
│  5. Mutations: Save (save/setConfig/update/create) + optional Delete    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Lifecycle UI States (Handled Automatically)                             │
│  • No Company Selected  ──► Clean prompt card                           │
│  • Sentinel id: "-1"    ──► Warning banner + link to Accounting Setup   │
│                             (optional blockSaveOnSentinel={true})       │
│  • 404 / Uninitialized  ──► Auto-enters Edit mode (or "Initialize" CTA) │
│  • Saved + View Mode    ──► ConfigReadView (auto-resolves lookup labels)│
│  • Saved + Edit Mode    ──► CrudForm + Save/Cancel (locks company swap) │
│  • Audit Modals         ──► RecordHistoryModal & HistoryViewModal       │
│  • Optional extraTabs   ──► Wraps Setup + mapping tabs in CrudTabs      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<config-module>/
├── config/
│   ├── module.config.js           # defineModuleConfig(FEATURE_KEYS.X, { ... })
│   └── form.config.js             # Zod schema + declarative sections & lookupKind fields
├── utils/
│   └── <config>Api.js             # getConfig, save/setConfig, lookups, getModelHistory, getHistory
├── components/                    # (Optional) Custom status banners or extraTab components
│   └── <CustomBannerOrTab>.jsx
├── page.jsx                       # ~20–35 lines rendering <CrudConfigPage />
└── __tests__/
    └── <config>.test.js           # Config + API + schema + sentinel tests
```

---

## 4. Canonical Implementation Blueprint

### 4.1 `page.jsx` (Standalone With `-1` Sentinel Guard)
```jsx
'use client';

import { CrudConfigPage } from '@/core';
import { PROCUREMENT_ACCOUNTING_CONFIG } from './config/module.config';
import { PROCUREMENT_ACCOUNTING_FORM_CONFIG } from './config/form.config';
import { procurementAccountingConfigApi } from './utils/procurementAccountingConfigApi';
import ProcurementSubledgerBanner from './components/ProcurementSubledgerBanner';

export default function ProcurementAccountingConfigPage() {
  return (
    <CrudConfigPage
      config={PROCUREMENT_ACCOUNTING_CONFIG}
      api={procurementAccountingConfigApi}
      formConfig={PROCUREMENT_ACCOUNTING_FORM_CONFIG}
      setupTitle="Procurement Accounting Configuration Setup"
      treat400AsEmpty={true}
      blockSaveOnSentinel={true}
      sentinelBlockMessage="Company Accounting Configuration must be created before saving procurement accounts."
      sentinelAlert={({ companyId }) => ({
        variant: 'warning',
        message:
          'This company has no base Accounting Configuration yet. Complete Accounting Configuration before mapping GL accounts.',
        actionLabel: 'Open Accounting Configuration',
        actionHref: `/accounting/accounting-configuration${companyId ? `?company=${encodeURIComponent(companyId)}` : ''}`,
      })}
      saveSuccessMessage="Procurement accounting configuration saved successfully."
      beforeFields={({ record }) => <ProcurementSubledgerBanner record={record} />}
    />
  );
}
```

### 4.2 Expected API Client Shape (`utils/<config>Api.js`)
`useCrudConfig` auto-discovers standard method names so your API stays lean:
- **Load config:** `getConfig(companyId)` (or `fetch(companyId)` / `get(companyId)`)
- **Save config:** `save(payload)` or `setConfig(payload)` — or separate `create(payload)` + `update(id, payload)`
- **Load lookups:** `lookups(companyId)` (or `getLookups(companyId)` / `getCompanyUtils(companyId)`)
- **Optional readiness status:** `getConfigStatus(companyId)`
- **Optional audit history:** `getModelHistory(params)` and `getHistory(recordId)`
- **Optional delete:** `delete(recordId)` (enabled via `allowDelete={true}`)

---

## 5. Working With Architecture F — Based on Situations

### Situation 1: Backend Returns `id: "-1"` Sentinel Placeholder for Uninitialized Accounting / COA
- **Problem:** In `TCL-NEXORA-ERP-API` (`procurement-accounting-config`, `payroll-accounting-config`), when a company has not created its base Accounting Configuration or Chart of Accounts yet, the `/utils/` or `/lookups/` response returns placeholder account entries with `id: "-1"`. Saving `"-1"` causes server corruption or `400` errors.
- **How to Handle:**
  1. `useCrudConfig` automatically runs `detectSentinelPlaceholder(rawLookupsData, sentinelKeys)` (default `sentinelKeys={['accounts']}`) and strips `"-1"` items via `stripSentinelRecords`.
  2. Set `blockSaveOnSentinel={true}` and customize `sentinelAlert={({ companyId }) => ({ message, actionLabel, actionHref })}` to show a clear warning banner with a direct button to initialize Accounting Configuration / Chart of Accounts.

### Situation 2: Backend Returns `400` Instead of `404` When No Config Exists Yet
- **Problem:** Some ERP singleton endpoints return HTTP `400` ("Configuration not found for company") rather than HTTP `404`.
- **How to Handle:** Set **`treat400AsEmpty={true}`** on `<CrudConfigPage />`. `useCrudConfig` treats that error cleanly as `record = null` ("Not Configured") and automatically opens initialization Edit mode (`autoEnterEditOnEmpty={true}` by default) when the user holds create/update rights!

### Situation 3: Singleton Config Plus Additional Mapping Tabs (e.g., Payroll Accounting Bridge or Payroll Settings)
- **Example:** `accounting/payroll-accounting-config` has both Company Default GL Accounts AND a "Payroll Component Mapping" tab; `payroll/payroll-settings` has core settings plus secondary settings tabs.
- **How to Handle:** Pass **`extraTabs`** to `<CrudConfigPage />`:
  ```jsx
  <CrudConfigPage
    defaultTabKey="defaults"
    defaultTabLabel="Default Accounts"
    extraTabs={[
      {
        key: 'component-map',
        label: 'Component Mapping',
        icon: 'solar:layers-broken',
        component: ComponentMappingTab, // receives full slotContext ({ companyId, record, lookups, can, reload })
      },
    ]}
  />
  ```
  `CrudConfigPage` automatically wraps the main settings card and your extra tabs in `<CrudTabs />`, preserving `?company=` across tab switches.

### Situation 4: Embedding an Arch F Config Inside an Arch E Workspace Hub
- **Example:** `accounting/accounting-configuration` embeds `AccountingConfig` and `ModuleGL` steps inside `CrudWorkspaceHub`.
- **How to Handle:** Pass **`embedded={true}`**, **`companyId={companyId}`**, and **`can={can}`** from `useWorkspaceScope()`:
  ```jsx
  <CrudConfigPage
    embedded={true}
    companyId={companyId}
    can={can}
    config={ACCOUNTING_CORE_CONFIG}
    api={accountingConfigApi}
    formConfig={ACCOUNTING_CORE_FORM_CONFIG}
  />
  ```
  In `embedded` mode, `CrudConfigPage` omits `ModuleGuard`, `PageTitle`, and the standalone company picker card, seamlessly inheriting the parent hub's scope!

### Situation 5: Preventing Accidental Data Loss Across Partial Field Updates
- **Lesson from Phase 0.1 (`payroll-accounting-config`):** If your `formConfig.transformSubmit` or payload builder omits fields that exist on the backend singleton (e.g., loan/advance GL accounts), a `PUT` save can silently wipe those fields!
- **How to Handle:** Include EVERY persisted field from the backend serializer in `form.config.js` (or ensure `PATCH` semantics / preserve untouched fields in `transformSubmit`), and verify in unit tests that all fields round-trip cleanly.

### Situation 6: Preventing Company Switch While Editing Unsaved Changes
- **How to Handle:** By default `allowCompanySwitchWhileEditing={false}` automatically disables the company selector while editing a saved configuration so users explicitly click **Save** or **Cancel** before switching tenants.

### Situation 7: Lookup Labels in Read Mode Without Duplicating Display Code
- **How to Handle:** Declare `lookupKind` (or `options`) in `form.config.js`. When not editing, `ConfigReadView` automatically resolves stored IDs against `lookups` (using `buildConfigLookupOptions` + `resolveConfigReadValue`) to display human-readable account names, journal names, booleans, and formatted values from the **exact same `form.config.js`** — zero duplicate `detail.config.js` needed!

---

## 6. Real Production Examples in This Codebase

- **ERP Config With `-1` Sentinel & Subledger Banner:** `src/app/(admin)/procurement-management/procurement-accounting-config/`
- **ERP Config With `-1` Sentinel + Readiness Status + `extraTabs`:** `src/app/(admin)/accounting/payroll-accounting-config/`
- **Clean System B ERP Configs:** `src/app/(admin)/sales-management/sales-configuration/`, `production-management/production-configuration/`
- **HRM Singleton Settings (with `extraTabs`):** `src/app/(admin)/attendance/attendance-settings/`, `payroll/payroll-settings/`
- **Embedded Arch F Inside Arch E:** `src/app/(admin)/accounting/accounting-configuration/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'F'`):
- **Root `page.jsx` must render `<CrudConfigPage>`** from `@/core`.
- **Legacy `CompanyConfigPage` is forbidden** (permanently retired).
- **Zero raw `fetch()` or raw `<Modal>`** — use `erpHttp` (ERP) / `http` (HRM), `zodResolver` from `@/core`, and `handleFormError`.
- Always check whether your backend endpoint expects `companyPayloadKey="company"` (default) vs `companyPayloadKey="company_id"` and `companyParamKey="company"` vs `"company_id"`!

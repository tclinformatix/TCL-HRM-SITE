# Architecture H — Specialized Interactive Workbench

> **Use When:** A screen's core user experience is an **irreducible domain-specific visual canvas, multi-step wizard, interactive allocator, inline spreadsheet, print calibrator, or executive cockpit** that cannot be expressed as a standard CRUD table, document form, singleton config, or tree.
>
> **Core `@/core` Engines:** `CrudWorkbenchPage`, `WorkbenchProvider`, `useWorkbenchScope`, `KpiStrip`, `WorkflowActionModal`, `CrudModal`, `AppModal`, `ActionConfirmModal`, `GlobalDropdown`, RHF/Zod input suite.

---

## 1. The Architecture H Rule: "Standardize the Perimeter, Preserve the Canvas"

Architecture H exists so teams never fall into either trap:
- **Trap 1 (Over-forging into CRUD):** Trying to cram a Gantt chart, Kanban board, AR payment-to-invoice allocator, or cheque coordinate calibrator into `SmartTableSection`.
- **Trap 2 (Wild West Monolith):** Writing a 1,500-line custom page that hand-rolls RBAC, company pickers, raw `fetch()`, raw `<Modal>`s, and ad-hoc `useState` forms.

With Architecture H, **`@/core` owns 100% of the perimeter AND every modal/API inside**, while **only the irreducible visual canvas is domain-custom**:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ STANDARDIZED @/core PERIMETER (<CrudWorkbenchPage />)                   │
│  • Fail-Closed Multi-Feature RBAC (useBulkPagePermissions)              │
│  • PageTitle + titleActions + Guidance anchors                          │
│  • Optional Autonomous companyScope (useCompanySolver + GlobalDropdown) │
│  • Standardized FilterContainer toolbar + toolbarActions                │
│  • Optional KpiStrip (stats)                                            │
│  • Missing-company & Empty-state guards                                 │
│  • <WorkbenchProvider> -> descendants read useWorkbenchScope()          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│     IRREDUCIBLE DOMAIN VISUAL CANVAS (children / canvas prop)           │
│     • AR Collections Allocator   • Gantt / Kanban / Dependency DAG      │
│     • AI SummaryForge Studio     • Cheque Coordinate Print Calibrator   │
│     • Daily Site Inline Grid     • GL Variance Waterfall                │
│     • Portfolio Cockpit          • Add Employee Onboarding Wizard       │
│     • Document Generator Studio  • Bank Advice Template Studio          │
│                                                                         │
│   STRICT INTERIOR RULES:                                                │
│     ✅ All API calls via `erpHttp` / `http` + TanStack `useQuery`/`useMutation`
│     ✅ All forms/modals via `CrudModal` + RHF + Zod (`@/core` `zodResolver`)
│     ✅ All workflow prompts via `WorkflowActionModal` / `ActionConfirmModal`
│     ✅ All money math via `erpMoney` & dates via `todayDhaka()`         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. When to Choose Architecture H vs Adjacent Architectures

| Compare Against | Choose **Arch H** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A / B / D** | The user interacts with a specialized canvas (drag/drop, split-pane allocation, live print preview, multi-step onboarding wizard, AI polling studio). | The screen is a list + detail or list + modal CRUD workflow (**Arch A**, **B**, or **D**). |
| **Arch C (Report Explorer)** | The user performs active **mutations / operational decisions** on the workspace (allocating credits, generating requisitions, saving templates, onboarding employees). | The screen is purely read-only reporting, drill-down, and PDF/Excel export (**Arch C**). |
| **Arch E (Workspace Hub)** | The route itself IS the interactive workbench. *(Note: Arch H canvases can also live as individual leaf tabs inside an Arch E hub — like Gantt/Kanban inside `projects/[code]`!)* | The route primarily orchestrates multiple peer feature tabs under `?tab=&sub_tab=` (**Arch E**). |

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<workbench-name>/
├── config/
│   ├── module.config.js           # defineModuleConfig(FEATURE_KEYS.X, { ... })
│   └── form.config.js             # Zod schemas for workbench action modals / wizard steps
├── utils/
│   └── <workbench>Api.js          # erpHttp / http API functions (ZERO raw fetch())
├── components/
│   └── <CanvasName>.jsx           # Focused, testable visual canvas using useWorkbenchScope()
├── modals/
│   └── <Action>Modal.jsx          # CrudModal + RHF + Zod (ZERO raw <Modal>)
├── page.jsx                       # Renders <CrudWorkbenchPage /> shell
└── __tests__/
    └── <workbench>.test.js        # Perimeter, calculations, canvas & modal tests
```

---

## 4. Canonical Implementation Blueprint

```jsx
'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Col } from 'react-bootstrap';
import {
  AppButton,
  CrudWorkbenchPage,
  FEATURE_KEYS,
  PERMISSIONS,
  WorkflowActionModal,
  useModal,
  useWorkbenchScope,
} from '@/core';
import { collectionsApi } from './utils/collectionsApi';
import { COLLECTIONS_CONFIG } from './config/module.config';
import CollectionsCanvas from './components/CollectionsCanvas';
import AllocateModal from './modals/AllocateModal';

const WORKBENCH_FEATURES = {
  [FEATURE_KEYS.WRITE_OFFS]: [PERMISSIONS.VIEW, PERMISSIONS.CREATE, PERMISSIONS.APPROVE],
};

const COMPANY_SCOPE = {
  utilsApi: () => collectionsApi.getUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
  clearParamsOnChange: ['customer'],
};

export default function CollectionsWorkbenchPage() {
  const [customerId, setCustomerId] = useState('');
  const allocateModal = useModal();

  return (
    <CrudWorkbenchPage
      config={COLLECTIONS_CONFIG}
      features={WORKBENCH_FEATURES}
      companyScope={COMPANY_SCOPE}
      requireCompany={true}
      filters={({ companyId }) => (
        <Col xs={12} sm={6} md={4}>
          {/* Secondary picker scoped to companyId */}
        </Col>
      )}
      toolbarActions={({ can }) =>
        can?.allocate && (
          <AppButton size="sm" variant="primary" onClick={allocateModal.show}>
            Auto-Match
          </AppButton>
        )
      }
      stats={({ scope }) => [
        { label: 'Open Receivables', value: scope.openTotal, icon: 'solar:wallet-broken', variant: 'primary' },
      ]}
      extraModals={({ companyId, reload }) => (
        <AllocateModal show={allocateModal.open} onHide={allocateModal.hide} companyId={companyId} onSuccess={reload} />
      )}
    >
      <CollectionsCanvas customerId={customerId} />
    </CrudWorkbenchPage>
  );
}
```

---

## 5. Working With Architecture H — Based on Situations

### Situation 1: Workbench Needs Permissions From Multiple Features
- **Example:** `sales-management/collections` uses `COLLECTIONS` permissions for allocations/certificates AND `WRITE_OFFS` permissions for write-off creation/approval.
- **How to Handle:** Pass `features={{ [FEATURE_KEYS.WRITE_OFFS]: [PERMISSIONS.VIEW, PERMISSIONS.CREATE, ...] }}` to `<CrudWorkbenchPage />`. Inside any child component, call `const { can, canByFeature } = useWorkbenchScope()` to gate individual buttons cleanly.
- **Custom Entry Gate:** If access requires *any* of several features rather than just `can.view`, pass `hasAccess={({ can, canByFeature, isSuperUser }) => Boolean(can.view || canByFeature[OTHER]?.view)}`.

### Situation 2: Company Scope Needs to Clear Secondary URL Params on Tenant Switch
- **Problem:** Switching Company while a Customer or Project is selected in the URL leaves stale entity IDs from Company A.
- **How to Handle:** Pass `clearParamsOnChange: ['customer']` (or `['project']`) inside `companyScope`. `CrudWorkbenchPage` automatically removes those URL query params when the user changes companies!

### Situation 3: Multi-Step Creation Wizards (e.g., `employee-onboarding/add-employee`)
- **Problem:** Onboarding an employee spans multiple validated steps with file uploads, cascading org dropdowns, and step navigation.
- **How to Handle:**
  1. Wrap the wizard inside `CrudWorkbenchPage` (or `ModuleGuard` + `PageTitle`) with a single `FormProvider` (`useForm` + `@/core` `zodResolver`).
  2. Use `@/core` RHF inputs (`RHFTextInput`, `RHFTextarea`, `RHFCompanyField`, `RHFDropdown`, `RHFDatePicker`, `RHFFileInput`) across every step — never legacy `TextFormInput` / `CompanyFilter` / `useDependencyDropdowns`.
  3. Validate step fields with `form.trigger(stepFieldNames)` before advancing, and map backend `400` errors on final submit with `handleFormError(err, form)`.

### Situation 4: Background Polling / Async Job Workbenches (e.g., AI `requisition-summarizer`, MRP Runs)
- **Problem:** User triggers a long-running backend job (AI summarization, MRP explosion) and needs live progress polling until completion.
- **How to Handle:** Use TanStack `useQuery` with dynamic `refetchInterval: (query) => (isRunning(query.state.data) ? 2000 : false)` rather than raw `setInterval` + `fetch()`. Automatically stops polling on completion or component unmount!

### Situation 5: Visual Canvas Embedded Inside an Arch E Workspace Hub
- **Example:** `GanttChart`, `KanbanBoard`, `DependencyNetwork`, `PowerInterestGrid`, and `ai-insights` live inside `planning-forecasting/projects/[code]` (`CrudWorkspaceHub`); `ChequePreview` calibrator lives inside `cheque-management`; `VarianceWaterfall` lives inside `gl-reconciliation`.
- **How to Handle:** Do **NOT** nest a second `<CrudWorkbenchPage>` inside `<CrudWorkspaceHub>`! Let the parent Arch E hub own the RBAC/company/project perimeter, consume `useWorkspaceScope()`, and still enforce **100% of Arch H interior rules** (`erpHttp`, TanStack Query, `CrudModal` + RHF/Zod, `WorkflowActionModal`, `erpMoney`).

### Situation 6: Custom Header or Custom Toolbar Layout
- **How to Handle:**
  - Need a custom hero header (e.g., Portfolio Cockpit)? Pass `header={(ctx) => <CockpitHeader {...ctx} />}` to replace the default `PageTitle`.
  - Need a completely bespoke toolbar instead of the default `FilterContainer` row? Pass `renderToolbar={(ctx) => <MyCustomToolbar {...ctx} />}`.
  - Need to disable the card wrapper around filters? Set `filterContainer={false}`.

### Situation 7: Unit-Testing a Canvas Component in Isolation
- **Bonus Feature:** `useWorkbenchScope()` deliberately returns a **safe default context object** when called outside `<CrudWorkbenchPage />`, so you can unit-test `<CollectionsCanvas />` or `<GanttChart />` directly in Vitest without boilerplate provider wrappers!

---

## 6. Real Production Examples in This Codebase

- **AR Collections & Allocation Workbench:** `src/app/(admin)/sales-management/collections/`
- **AI Requisition Summarizer (`SummaryForge`) & Daily Site Inline Grid:** `src/app/(admin)/requisition-management/requisition-summarizer/`, `daily-site-requisitions/`
- **Executive Portfolio Cockpit:** `src/app/(admin)/planning-forecasting/cockpit/`
- **Embedded Visual Canvases (Gantt, Kanban, DAG, Power-Interest, AI Insights, Cheque Calibrator, GL Waterfall):** `planning-forecasting/projects/[code]/`, `accounting/cheque-management/`, `inventory-management/gl-reconciliation/`
- **HRM Wizards & Template Studios:** `employee-onboarding/add-employee/`, `core-hr/generate-documents/`, `payroll/bank-advice-templates/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'H'`):
- **Root `page.jsx` must render `<CrudWorkbenchPage>`** from `@/core`.
- **Zero legacy workbench primitives:** `CompanySelector`, `CompanyFilter`, `PageAccessGuard`, `ModuleStateGuard`, `ReasonModal`, `DocumentParts` are forbidden.
- **Zero raw `fetch()`, raw `<Modal>`, or `@hookform/resolvers/zod`** anywhere inside the workbench or its child modals.
- **Keep `page.jsx` thin:** Extract the visual canvas into `components/<Canvas>.jsx` and action forms into `modals/<Action>Modal.jsx` so the workbench never grows back into a 1,300-line monolith.

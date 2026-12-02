# Reusable Hooks & Components Developer Handbook

Welcome to the **Nexora ERP Reusable Hooks & Components Reference Guide**.

This documentation directory is explicitly organized into **Current (Modern) Architecture** and **Legacy (Deprecated) Architecture** to guide frontend engineers on what to use when building or refactoring modules, and what to avoid or replace when maintaining older screens.

---

## 📁 Directory Structure & Taxonomy

```
docs/reusable-components-and-hooks/
├── README.md                           # Master Architecture Guide & Index (this document)
│
├── current/                            # 🌟 CURRENT ARCHITECTURE (ALWAYS USE THIS)
│   ├── hooks/                          # 16 Modern React Custom Hooks
│   │   ├── useCrudList.md              # Master listing hook (TanStack Query v5 + URL sync + bundled props)
│   │   ├── useDependencyDropdowns.md   # Cascading selector engine with automatic child cleanup
│   │   ├── useRecordActions.md         # Row action orchestrator (delete, view, audit modals)
│   │   ├── useActionConfirm.md         # Declarative confirmation dialog controller
│   │   ├── useModulePermissions.md     # Module RBAC evaluator returning camelCase boolean flags
│   │   ├── useCompanyFilter.md         # Multi-tenant company context and URL synchronizer
│   │   ├── useDetailsWorkflow.md       # Workflow mutations (submit, approve, reject, delete)
│   │   ├── useCurrentEmployee.md       # Authenticated employee profile context for "My" pages
│   │   ├── useTabState.md              # URL query-synchronized tab controller
│   │   ├── useCrossPageSelection.md    # Multi-page checkbox selection with "Select all matching"
│   │   ├── useRowSelection.md          # Screen-safe row selection with anti-stale ID protection
│   │   ├── useModalView.md             # Modal visibility micro-controller ({ open, show, hide })
│   │   ├── useDebounceSearchSync.md    # Debounced search input synchronizer
│   │   ├── useUrlParamSync.md          # Reactive URL query parameter patcher
│   │   ├── useModuleUtils.md           # Static and dynamic option lookups fetcher
│   │   └── useBulkUploadJob.md         # Background Excel import polling engine
│   │
│   └── components/                     # 49 Modern Reusable Components
│       ├── ModuleGuard.md              # Unified listing page guard (permissions, loading, 404/500)
│       ├── CrudFilterBar.md            # Declarative filter bar auto-rendered from module.config.js
│       ├── SmartTableSection.md        # High-density table with built-in search, pagination, actions
│       ├── TableColumns.md             # Global make*Column factories for standardized table columns
│       ├── EmployeeCell.md             # Canonical employee identity table cell primitive
│       ├── CrudModal.md                # Standard Create/Edit modal with React Hook Form & Zod
│       ├── DetailsStateGuard.md        # Details page guard (loading skeleton, 404 fallback, permissions)
│       ├── DetailsHeader.md            # Top sticky header with back button, breadcrumbs, status, actions
│       ├── DetailsCard.md              # Section card container & DetailsField auto-formatting engine
│       ├── EmployeeSectionCard.md      # Standardized employee profile card
│       ├── DetailsActionsRenderer.md   # Modernized action button dispatcher
│       ├── SubTable.md                 # Dual-engine sub-table (in-memory & TanStack Query pagination)
│       ├── PaginationBar.md            # Standalone pagination bar with rows-per-page selector
│       ├── GroupedSmartTableSection.md # Accordion-grouped table sections
│       ├── RHFTextInput.md             # RHF text input with auto validation error display
│       ├── RHFNumberInput.md           # Numeric input with scroll guard and number parsing
│       ├── RHFCurrencyInput.md         # Formatted currency input (৳ prefix, thousands separators)
│       ├── RHFPercentInput.md          # Percentage rate input with % adornment
│       ├── RHFTextarea.md              # RHF multi-line text input with char counter
│       ├── RHFSwitch.md                # RHF boolean toggle switch
│       ├── RHFCheckbox.md              # Single square boolean checkbox
│       ├── RHFCheckboxGroup.md         # Multi-select checkbox scrollable group for arrays
│       ├── RHFRadioGroup.md            # Mutually exclusive radio buttons (inline or stacked)
│       ├── RHFSearchableDropdown.md    # Pre-wired UniversalSearchableDropdown wrapper
│       ├── RHFMultiSelectDropdown.md   # Pre-wired UniversalMultiSelectDropdown wrapper with badges
│       ├── RHFDropdown.md              # RHF dropdown connected to dropdownRegistry
│       ├── RHFDatePicker.md            # RHF date picker with ISO-8601 formatting
│       ├── RHFTimePicker.md            # RHF time picker (HH:MM) with clock icon
│       ├── RHFFileInput.md             # RHF file upload with preview badge and clear button
│       ├── RHFCompanyFilter.md         # RHF company selector with single-company auto-hide
│       ├── CompanyFilter.md            # Multi-tenant company selector with single auto-propagate
│       ├── FilterContainer.md          # Smart container wrapper with zero-content auto-suppression
│       ├── UniversalSearchableDropdown.md # Async autocomplete select with infinite scroll
│       ├── UniversalMultiSelectDropdown.md# Tagged multi-select dropdown
│       ├── UniversalDatePicker.md      # Standalone date and range picker
│       ├── FileUploadComponent.md      # Drag-and-drop file attachment uploader
│       ├── ActionConfirmModal.md       # Versatile confirmation dialog with warning/danger variants
│       ├── DeleteConfirmModal.md       # Dedicated safe record deletion modal
│       ├── DecisionModal.md            # Workflow decision modal (Approve/Reject) with remarks
│       ├── RecordHistoryModal.md       # Audit timeline modal showing field-level change history
│       ├── BulkUploadModal.md          # 2-step Excel bulk import dialog with template download
│       ├── AppModal.md                 # Base modal primitive with static backdrop and sticky footer
│       ├── AppButton.md                # Standard button with loading spinners and soft variants
│       ├── AppBadge.md                 # Universal theme-aware badge primitive for light and dark modes
│       ├── StatusBadge.md              # Single source of truth for status badges & color palette
│       ├── DateBadge.md                # Standardized tabular date badge with calendar icon
│       ├── CountBadge.md               # Standardized numeric count pill badge with click navigation
│       ├── DocumentDownloadButton.md   # Secure blob download button with 404 error toasts
│       ├── TableLink.md                # Navigational link inside table columns with right-click support
│       ├── RichActionDropdown.md       # Three-dot kebab row action menu
│       └── CardTabs.md                 # Card-styled tab navigation bar with count badges
│
└── legacy/                             # ⚠️ LEGACY / DEPRECATED ARCHITECTURE (DO NOT USE IN NEW WORK)
    ├── hooks/
    │   ├── useFetchList.md             # Deprecated imperative fetcher with manual refs & prop drilling
    │   ├── useModuleFilters.md         # Deprecated flat filter parser replaced by useCrudList
    │   └── useQueryParams.md           # Deprecated raw query reader replaced by useUrlFilter
    │
    └── components/
        ├── PageAccessGuard.md          # Deprecated duplicate access guard replaced by ModuleGuard
        ├── ModuleStateGuard.md         # Deprecated state guard replaced by ModuleGuard / DetailsStateGuard
        ├── DetailsPageHeader.md        # Deprecated AST child-parsing header replaced by DetailsHeader
        ├── LegacyWorkflowButtons.md    # Deprecated Submit/Reverse/Delete button groups
        └── LegacyFilterPanels.md       # Deprecated 400-line *Filters.jsx files replaced by CrudFilterBar
```

---

## ⚡ Side-by-Side: Legacy vs. Current Architecture

| Architectural Layer | ⚠️ Legacy Pattern (DO NOT USE) | 🌟 Current Pattern (ALWAYS USE) |
| :--- | :--- | :--- |
| **Data Fetching** | `useFetchList`: Imperative `useState`, manual `requestIdRef` race-condition mitigation, white-screen table flickers, and prop-drilling `fetchList` down 4 layers. | [`useCrudList`](current/hooks/useCrudList.md): TanStack Query v5 with `keepPreviousData` (zero table flicker), automatic URL query sync, and pre-bundled props (`filterProps`, `tableProps`). |
| **Filter Bars** | Hand-crafted `*Filters.jsx` files (300–500 lines per module of manual `<SearchableDropdown>` JSX). | [`CrudFilterBar`](current/components/CrudFilterBar.md): 100% declarative; auto-generated from `filterKeys` in [`module.config.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/.refactor/01_DROPDOWN_AND_UTILS_SYSTEM.md). |
| **Cascading Dropdowns** | Multiple manual `useEffect` cascades clearing child states by hand (often leading to stale filter bugs). | [`useDependencyDropdowns`](current/hooks/useDependencyDropdowns.md): Declarative dependency graph; recursive clearing of child & grandchild values. |
| **Page Access Guarding**| Double nested `<PageAccessGuard>` + `<ModuleStateGuard>` (firing duplicate network requests to `/bulk-check/`). | [`ModuleGuard`](current/components/ModuleGuard.md) (listing) and [`DetailsStateGuard`](current/components/DetailsStateGuard.md) (details): Consumes pre-resolved permissions with zero redundant network checks. |
| **Permissions Check** | Array checks with raw strings: `perms.includes('employee-resignation')`. | [`useModulePermissions`](current/hooks/useModulePermissions.md): Pre-evaluates privileges into camelCase boolean flags (`can.view`, `can.create`, `can.update`, `can.delete`). |
| **Forms & Validation** | Raw `useState(formData)` + manual checks in `handleSubmit` + disconnected toasts. | React Hook Form + **Zod Schema** ([`CrudModal`](current/components/CrudModal.md) + [`@/components/form/rhf`](current/components/RHFTextInput.md)). |
| **Form Inputs** | Raw `<Form.Group>`, `<Form.Label>`, manual `isInvalid` and error message markup. | Controlled RHF Inputs ([`RHFTextInput`](current/components/RHFTextInput.md), [`RHFDropdown`](current/components/RHFDropdown.md), [`RHFCurrencyInput`](current/components/RHFCurrencyInput.md), [`RHFDatePicker`](current/components/RHFDatePicker.md)). |
| **Table Component** | `<TableView>` with raw tables, manual math, and custom pagination wrappers. | [`SmartTableSection`](current/components/SmartTableSection.md): High-density container with built-in search, sequence numbers `#`, pagination, and permission-gated row action mappings. |
| **Table Columns** | Inline `render` JSX duplicated in every `*TableConfig.js` (diverging Employee, Date, Currency, Status cells). | [`TableColumns`](current/components/TableColumns.md) (`makeEmployeeColumn`, `makeStatusColumn`, `makeDateColumn`, `makeCurrencyColumn`, etc.) + [`EmployeeCell`](current/components/EmployeeCell.md): Global column factories exported from `@/core`. |
| **Table Drilldown** | Imperative `onClick={() => router.push(...)}` (broken right-click "Open in new tab"). | [`TableLink`](current/components/TableLink.md): Next.js `<Link>` supporting normal click, middle-click, and right-click "Open in new tab". |
| **Row Actions** | 8–10 lines of JSX per action button + duplicate `useState` delete confirmation flags per page. | [`useRecordActions`](current/hooks/useRecordActions.md): Handles Delete, View, Record History, and Model History; provides pre-rendered modals. |
| **Details Headers** | Legacy `DetailsPageHeader.jsx` (130 lines of runtime AST reflection parsing JSX children). | [`DetailsHeader`](current/components/DetailsHeader.md): Declarative header consuming `canonicalActions.js` and `handlers` from `useDetailsWorkflow`. |
| **Details Workflow** | 1,468-line monolithic `DetailsActionsRenderer.jsx` with 12 manual boolean flags and static toast strings. | [`useDetailsWorkflow`](current/hooks/useDetailsWorkflow.md): TanStack mutations, auto-invalidates queries, renders backend API response toasts. |
| **Workflow Decision Modals**| Copy-pasted 150-line `<Modal>` JSX for Approve and Reject dialogs on every page. | [`DecisionModal`](current/components/DecisionModal.md) / [`ApproveModal`](current/components/DecisionModal.md) / [`RejectModal`](current/components/DecisionModal.md): Reusable dialogs with mandatory remarks validation on negative actions. |
| **Metadata Display** | Ad-hoc `<Col><strong>Label:</strong> {val}</Col>` markup copy-pasted across cards. | [`DetailsCard`](current/components/DetailsCard.md) & [`DetailsField`](current/components/DetailsCard.md): Auto-formats currency `৳`, dates, status pills, downloads, and empty states `—`. |
| **File Downloads** | Imperative `fetch` + blob conversion + `<a download>` fallback duplicated across 20+ pages. | [`DocumentDownloadButton`](current/components/DocumentDownloadButton.md): Authenticated blob streaming with loading spinners and 404 error toasts. |
| **Status Badges** | Arbitrary inline CSS or manual `badge-success` classes. | [`StatusBadge`](current/components/StatusBadge.md): Universal source of truth; maps any backend status string to standard colors & dots. |

---

## 🏗️ Modern Architecture Data Flow

```mermaid
flowchart TD
    subgraph Layer 1: Access & Scope
        MG[ModuleGuard / DetailsStateGuard]
        CF[useCompanyFilter]
        MP[useModulePermissions]
    end

    subgraph Layer 2: State & Data Engine
        UCL[useCrudList]
        UDD[useDependencyDropdowns]
        UDW[useDetailsWorkflow]
        URA[useRecordActions]
    end

    subgraph Layer 3: Presentation Components
        CFB[CrudFilterBar]
        STS[SmartTableSection / SubTable]
        DH[DetailsHeader]
        DC[DetailsCard / EmployeeSectionCard]
        CM[CrudModal + RHF Inputs]
        MOD[DecisionModal / DeleteConfirmModal]
    end

    MG --> UCL
    CF --> UCL
    MP --> UCL
    UCL -- filterProps --> CFB
    UCL -- tableProps --> STS
    UDW -- handlers --> DH
    URA -- action triggers --> MOD
```

---

## 🚀 Canonical Modern Implementation: Standard Listing Page

```jsx
'use client';

import React from 'react';
import ModuleGuard from '@/components/guards/ModuleGuard';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { useRecordActions } from '@/hooks/useRecordActions';
import { useModal } from '@/hooks/useModalView';
import { MY_MODULE_CONFIG } from './config/module.config';
import myModuleApi from './utils/myModuleApi';
import useMyModuleTableConfig from './hooks/useMyModuleTableConfig';
import CreateMyModuleModal from './modals/CreateMyModuleModal';

export default function MyModuleListPage() {
  const createModal = useModal();
  const { can, loading: permissionsLoading } = useModulePermissions(MY_MODULE_CONFIG.featureName);

  // 1. Data, URL state, and bundled props via useCrudList:
  const {
    filterProps,
    tableProps,
    refetch,
    apiError,
  } = useCrudList(MY_MODULE_CONFIG, myModuleApi);

  // 2. Action handlers (Delete, History, View) via useRecordActions:
  const {
    handleDeleteClick,
    deleteModalComponent,
    recordHistoryModalComponent,
  } = useRecordActions({
    modelName: MY_MODULE_CONFIG.title,
    deleteApiFn: myModuleApi.delete,
    onDeleteSuccess: refetch,
  });

  // 3. Table columns & row actions configuration:
  const { columns, actions } = useMyModuleTableConfig({
    can,
    onDelete: handleDeleteClick,
  });

  return (
    <ModuleGuard
      config={MY_MODULE_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={apiError}
    >
      {/* Declarative Filter Bar */}
      <CrudFilterBar
        {...filterProps}
        canCreate={can.create}
        onCreateClick={createModal.show}
      />

      {/* High-density Smart Table */}
      <SmartTableSection
        {...tableProps}
        columns={columns}
        actions={actions}
        can={can}
      />

      {/* Creation Modal */}
      <CreateMyModuleModal
        show={createModal.open}
        onHide={createModal.hide}
        onSuccess={refetch}
      />

      {/* Pre-rendered modal actions */}
      {deleteModalComponent}
      {recordHistoryModalComponent}
    </ModuleGuard>
  );
}
```

---

## 📖 Direct Links to Documentation

### 🌟 Current Architecture
- **Hooks:** [`docs/reusable-components-and-hooks/current/hooks/`](current/hooks/)
  - [`useCrudList`](current/hooks/useCrudList.md)
  - [`useDependencyDropdowns`](current/hooks/useDependencyDropdowns.md)
  - [`useRecordActions`](current/hooks/useRecordActions.md)
  - [`useActionConfirm`](current/hooks/useActionConfirm.md)
  - [`useModulePermissions`](current/hooks/useModulePermissions.md)
  - [`useCompanyFilter`](current/hooks/useCompanyFilter.md)
  - [`useDetailsWorkflow`](current/hooks/useDetailsWorkflow.md)
  - [`useCurrentEmployee`](current/hooks/useCurrentEmployee.md)
  - [`useTabState`](current/hooks/useTabState.md)
  - [`useCrossPageSelection`](current/hooks/useCrossPageSelection.md)
  - [`useRowSelection`](current/hooks/useRowSelection.md)
  - [`useModalView`](current/hooks/useModalView.md)
  - [`useDebounceSearchSync`](current/hooks/useDebounceSearchSync.md)
  - [`useUrlParamSync`](current/hooks/useUrlParamSync.md)
  - [`useModuleUtils`](current/hooks/useModuleUtils.md)
  - [`useBulkUploadJob`](current/hooks/useBulkUploadJob.md)
- **Components:** [`docs/reusable-components-and-hooks/current/components/`](current/components/)
  - Listing: [`ModuleGuard`](current/components/ModuleGuard.md), [`CrudFilterBar`](current/components/CrudFilterBar.md), [`SmartTableSection`](current/components/SmartTableSection.md), [`TableColumns`](current/components/TableColumns.md), [`EmployeeCell`](current/components/EmployeeCell.md), [`SubTable`](current/components/SubTable.md), [`PaginationBar`](current/components/PaginationBar.md), [`GroupedSmartTableSection`](current/components/GroupedSmartTableSection.md)
  - Details: [`DetailsStateGuard`](current/components/DetailsStateGuard.md), [`DetailsHeader`](current/components/DetailsHeader.md), [`DetailsCard`](current/components/DetailsCard.md), [`EmployeeSectionCard`](current/components/EmployeeSectionCard.md), [`DetailsActionsRenderer`](current/components/DetailsActionsRenderer.md)
  - Modals: [`CrudModal`](current/components/CrudModal.md), [`DecisionModal`](current/components/DecisionModal.md), [`DeleteConfirmModal`](current/components/DeleteConfirmModal.md), [`ActionConfirmModal`](current/components/ActionConfirmModal.md), [`RecordHistoryModal`](current/components/RecordHistoryModal.md), [`BulkUploadModal`](current/components/BulkUploadModal.md), [`AppModal`](current/components/AppModal.md)
  - Form & RHF: [`RHFTextInput`](current/components/RHFTextInput.md), [`RHFNumberInput`](current/components/RHFNumberInput.md), [`RHFCurrencyInput`](current/components/RHFCurrencyInput.md), [`RHFPercentInput`](current/components/RHFPercentInput.md), [`RHFTextarea`](current/components/RHFTextarea.md), [`RHFSwitch`](current/components/RHFSwitch.md), [`RHFCheckbox`](current/components/RHFCheckbox.md), [`RHFCheckboxGroup`](current/components/RHFCheckboxGroup.md), [`RHFRadioGroup`](current/components/RHFRadioGroup.md), [`RHFSearchableDropdown`](current/components/RHFSearchableDropdown.md), [`RHFMultiSelectDropdown`](current/components/RHFMultiSelectDropdown.md), [`RHFDropdown`](current/components/RHFDropdown.md), [`RHFDatePicker`](current/components/RHFDatePicker.md), [`RHFTimePicker`](current/components/RHFTimePicker.md), [`RHFFileInput`](current/components/RHFFileInput.md), [`RHFCompanyFilter`](current/components/RHFCompanyFilter.md), [`UniversalSearchableDropdown`](current/components/UniversalSearchableDropdown.md), [`UniversalMultiSelectDropdown`](current/components/UniversalMultiSelectDropdown.md), [`UniversalDatePicker`](current/components/UniversalDatePicker.md), [`FileUploadComponent`](current/components/FileUploadComponent.md)
  - UI Controls: [`CompanyFilter`](current/components/CompanyFilter.md), [`FilterContainer`](current/components/FilterContainer.md), [`StatusBadge`](current/components/StatusBadge.md), [`DocumentDownloadButton`](current/components/DocumentDownloadButton.md), [`TableLink`](current/components/TableLink.md), [`RichActionDropdown`](current/components/RichActionDropdown.md), [`CardTabs`](current/components/CardTabs.md), [`AppButton`](current/components/AppButton.md)

### ⚠️ Legacy Architecture (Reference & Migration Guides)
- **Hooks:** [`docs/reusable-components-and-hooks/legacy/hooks/`](legacy/hooks/)
  - [`useFetchList`](legacy/hooks/useFetchList.md): Why it is deprecated & step-by-step migration to `useCrudList`.
  - [`useModuleFilters`](legacy/hooks/useModuleFilters.md): Why it is deprecated & replacement by `useCrudList` / `useDependencyDropdowns`.
  - [`useQueryParams`](legacy/hooks/useQueryParams.md): Why it is deprecated & replacement by `useUrlFilter`.
- **Components:** [`docs/reusable-components-and-hooks/legacy/components/`](legacy/components/)
  - [`PageAccessGuard`](legacy/components/PageAccessGuard.md): Duplicate network calls issue & replacement by `ModuleGuard`.
  - [`ModuleStateGuard`](legacy/components/ModuleStateGuard.md): Replacement by `ModuleGuard` and `DetailsStateGuard`.
  - [`DetailsPageHeader`](legacy/components/DetailsPageHeader.md): AST child-reflection issue & replacement by `DetailsHeader`.
  - [`LegacyWorkflowButtons`](legacy/components/LegacyWorkflowButtons.md): Prop-drilled button groups & replacement by `DetailsHeader` + `useDetailsWorkflow`.
  - [`LegacyFilterPanels`](legacy/components/LegacyFilterPanels.md): Hand-crafted 400-line filter files & replacement by `CrudFilterBar`.

# Enterprise Module Architecture & Modernization Standards

This document serves as the single source of truth for modernizing and implementing feature modules across the application suite. All List Pages, Details Pages, and CRUD Modals must strictly follow these standard enterprise patterns.

---

## 1. Directory & File Structure

Every admin feature module should adopt a flat, feature-based directory layout:

```text
src/app/(admin)/[feature-group]/[module-name]/
├── page.jsx                        # Main List Page Orchestrator
├── [id]/
│   └── page.jsx                    # Details / Overview Page
├── components/                     # Feature-specific display & filter components
│   └── [ModuleName]Filters.jsx     # High-density Filter Bar Component
├── modals/                         # Feature-specific CRUD Modal Dialogs
│   ├── Create[Entity]Modal.jsx     # Modal for creating records
│   └── Edit[Entity]Modal.jsx       # Modal for editing records
├── hooks/                          # Feature-specific hooks (table configs, custom logic)
│   └── use[Entity]TableConfig.js   # SmartTable column & action definitions
└── utils/                          # API Service Layer
    └── [entity]Api.js              # Standardized API client functions
```

---

## 2. Global Hooks Reference

| Hook Name | Source | Purpose / Best Practice |
| :--- | :--- | :--- |
| `useCompanyFilter` | `@/hooks/useCompanyFilter` | Manages initial company fetching (`getUtils({ static: 'true' })`), active company context, and URL sync (`?company=...`). |
| `useDependencyDropdowns` | `@/hooks/useDependencyDropdowns` | Standardized cascading dependent dropdowns (Company → Project → Work Type → etc.), handling dynamic lookups, search, pagination, filter count, and URL patching. |
| `useFetchList` | `@/hooks/useFetchList` | Manages paginated list fetching, table loading state, pagination info, API error state, and auto-fetch triggers. |
| `useRecordActions` | `@/hooks/useRecordActions` | Orchestrates row-level actions (View navigation, Delete confirmation modal, Record history modal, Model history modal). |
| `useModulePermissions` | `@/hooks/useModulePermissions` | Fetches RBAC permissions (`can.view`, `can.create`, `can.update`, `can.delete`, `can.auditViewModel`). |
| `useModal` | `@/hooks/useModalView` | Lightweight state controller for overlay dialogs (`open`, `show`, `hide`). |
| `useUrlFilter` | `@/hooks/useUrlFilter` | Declaratively updates URL query search parameters without triggering full-page navigation. |
| `useDebounceSearchSync` | `@/hooks/useDebounceSearchSync` | Debounces local search input state (default 450ms) and syncs with URL search parameters. |

---

## 3. Global Components Reference

| Component | Source | Usage Standard |
| :--- | :--- | :--- |
| `CompanyFilter` | `@/components/ui/CompanyFilter` | **Mandatory** global company dropdown selector across all filters and modals. |
| `AppModal` | `@/components/ui/AppModal` | **Mandatory** overlay modal wrapper replacing legacy Bootstrap `Modal` components. Features uniform styling, loading overlays, submit/cancel action buttons. |
| `ModuleActionModals` | `@/hooks/useRecordActions` | Standardized orchestrator for rendering global Delete Confirm and History modals. |
| `ModuleStateGuard` | `@/components/guards/ModuleStateGuard` | Page-level initialization state guard handling permission checks, company selection prompts, and API error banners. |
| `PageAccessGuard` | `@/components/guards/PageAccessGuard` | Page-level permission protection wrapper. |
| `SmartTableSection` | `@/components/table/SmartTableSection` | Enterprise table wrapper rendering high-density tables with search, pagination, header action buttons, and empty states. |
| `FilterContainer` | `@/components/ui/FilterContainer` | Container wrapping high-density filter inputs with active filter count badges and remove pills. |
| `FilterActionButtons` | `@/components/ui/FilterActionButtons` | Standard action button strip containing Reset, Create, and Model History buttons. |
| `DetailsPageHeader` | `@/components/details/DetailsPageHeader` | Standardized header bar for Details Pages supporting Back navigation, Status Badges, Edit Modal triggers, Delete, and Audit History. |

---

## 4. Standard List Page Pattern (`page.jsx`)

List pages must orchestrate data fetching, filters, permissions, and modals using standardized hooks:

```jsx
'use client';

import { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import [ModuleName]Filters from './components/[ModuleName]Filters';
import Create[Entity]Modal from './modals/Create[Entity]Modal';
import { [entity]Api } from './utils/[entity]Api';
import { use[Entity]TableConfig } from './hooks/use[Entity]TableConfig';

const [ModuleName]Page = () => {
    const FEATURE_NAME = '[feature-name]';

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(() => ({
        [dependent_field]: {
            dependsOn: 'company',
            apiKey: '[api_key]',
            queryParamKey: '[query_param_id]',
            responseKey: '[response_key]',
            label: '[Field Label]',
        },
    }), []);

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => [entity]Api.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // 4. Cascading Dropdowns & URL Sync
    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(
        [entity]Api.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            [dependent_field]: dropdownFields.[dependent_field],
        },
        { defaultPageSize: 10 }
    );

    // 5. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList([entity]Api.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const recordActions = useRecordActions({
        modelName: '[Entity Name]',
        basePath: '/[module-path]',
        selectedCompany: company,
        deleteApiFn: [entity]Api.delete,
        historyApiFn: [entity]Api.getHistory,
        modelHistoryApiFn: [entity]Api.getHistory,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const { columns, actions } = use[Entity]TableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="[Sub Module]"
                title="[Module Title]"
            >
                <PageTitle title="[Module Title]" />

                <Row>
                    <Col xl={12}>
                        <[ModuleName]Filters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <Create[Entity]Modal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default [ModuleName]Page;
```

---

## 5. Standard CRUD Modal Pattern (`modals/`)

All modals must use `AppModal` for structural uniformity. Never use inline edit modes on details pages; use `Edit[Entity]Modal` instead.

```jsx
'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';

const Create[Entity]Modal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({ company: '', name: '' });

    useEffect(() => {
        if (show) {
            setFormData({ company: preselectedCompany || '', name: '' });
        }
    }, [show, preselectedCompany]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!formData.name.trim()) return;
        onSubmit(formData);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create [Entity]"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create [Entity]"
            submitting={submitting}
            submitDisabled={!formData.name.trim()}
        >
            <Row className="g-3">
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => setFormData((prev) => ({ ...prev, company: e.target.value }))}
                            disabled
                        />
                    </Col>
                )}

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default Create[Entity]Modal;
```

---

## 6. Standard Details Page Pattern (`[id]/page.jsx`)

Details pages must use `EditModal` overlays (never inline edit mode) and URL query param synchronization (`useUrlFilter` + `useDebounceSearchSync`) for child list tables:

```jsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import Edit[Entity]Modal from '../modals/Edit[Entity]Modal';

const [Entity]DetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();
    const recordId = params?.id;

    // RBAC
    const { loading: permissionsLoading, can } = useModulePermissions('[feature-name]');
    const editModal = useModal();

    // URL Search & Pagination Sync for Child Tables
    const page = searchParams.get('page') || '1';
    const pageSize = searchParams.get('page_size') || '10';
    const urlSearch = searchParams.get('search') || '';
    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => { setSearchText(urlSearch); }, [urlSearch]);
    useDebounceSearchSync(searchText, patchUrl);

    return (
        <PageAccessGuard featureName="[feature-name]" requiredAction="view">
            <PageTitle title="[Entity] Details" />

            <DetailsPageHeader
                record={details}
                can={can}
                api={[entity]Api}
                modelName="[Entity]"
                setIsEditing={editModal.show}  // Triggers Modal instead of inline mode
                fallbackUrl="/[feature-path]/[entity]"
            />

            {/* Overview & Child Tables */}

            <Edit[Entity]Modal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
            />
        </PageAccessGuard>
    );
};
```

---

## 7. Standard Table Configuration Hook Pattern (`hooks/use[Entity]TableConfig.js`)

All table columns and row action menus consumed by `SmartTableSection` and `TableView` must strictly follow the standard column and action schemas. **Do NOT use TanStack Table properties (`header`, `accessorKey`, `cell`)**; `TableView` expects `key`, `label`, and `render`.

```jsx
import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';

export const use[Entity]TableConfig = ({
    can = {},
    onView,
    onEdit,
    onDelete,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {value || row?.name || '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge value={value ?? row?.status} />
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
                render: (value, row) => (
                    <span className="text-muted fs-12 font-monospace">
                        {value ? formatDateText(value) : '—'}
                    </span>
                ),
            },
        ],
        []
    );

    // 2. Action Items: { key, label, icon, variant, visible, onClick }
    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View Details',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            visible: can.view !== false,
            onClick: (row) => onView?.(row),
        },
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: can.update !== false,
            onClick: (row) => onEdit?.(row),
        },
        {
            key: 'history',
            label: 'Record Audit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView !== false || can.auditViewModel !== false,
            onClick: (row) => onHistory?.(row),
        },
        {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visible: can.delete !== false,
            onClick: (row) => onDelete?.(row),
        },
    ], [can, onView, onEdit, onHistory, onDelete]);

    return { columns, actions };
};

export default use[Entity]TableConfig;
```

---

## Summary Checklist for Modernizing Any Module

1. [ ] **Folder Structure**: Create `modals/`, `components/`, `hooks/`, and `utils/` directories.
2. [ ] **API Service Layer**: Update `[entity]Api.js` to serialize object query params (`getUtils` and `get`).
3. [ ] **Company Context**: Integrate `useCompanyFilter` and `CompanyFilter` component.
4. [ ] **Cascading Dropdowns**: Use `useDependencyDropdowns` for filter bar and creation/edit modals.
5. [ ] **Table Configuration**: Use `use[Entity]TableConfig.js` with `{ key, label, render }` schema and standard `actions` array.
6. [ ] **State & Permissions**: Wrap page with `PageAccessGuard`, `ModuleStateGuard`, `useFetchList`, and `useModulePermissions`.
7. [ ] **Actions & History**: Implement `useRecordActions` and `ModuleActionModals`.
8. [ ] **Modal Design**: Use `AppModal` for all overlays; replace inline edit modes with `EditModal`.
9. [ ] **URL Sync**: Use `useUrlFilter` and `useDebounceSearchSync` for table search and pagination.


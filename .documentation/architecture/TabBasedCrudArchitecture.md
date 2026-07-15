# Tab-Based CRUD Architecture Blueprint

This document captures the standardized pattern for implementing high-performance, URL-synchronized, and secure CRUD operations inside tab panels. It uses the `Strategic Goals` tab as the reference implementation.

---

## 1. Directory Structure

A feature tab folder is organized with the following structure:
```bash
_features/goals/
├── components/
│   ├── GoalsModal.jsx         # Create & Edit form modal
│   └── GoalDetailModal.jsx    # Read-only details view modal
├── hooks/
│   └── useGoalsTableConfig.js # Column definitions and actions mapping
└── GoalsTab.jsx               # Tab coordinator orchestrating state & hooks
```

---

## 2. Key Hooks Orchestration

The pattern coordinates four foundational hooks to manage data flow:
1. **`useModulePermissions`**: Resolves action scopes (`view`, `create`, `edit`, `delete`, `auditViewModel`).
2. **`useModuleFilters`**: Synchronizes current page, search text, and page size directly to URL search params.
3. **`useFetchList`**: Connects pagination state, query parameters, and loader state with API endpoints.
4. **`useRecordActions`**: Centralizes deletion alerts and records/model audit logs under standardized modals.

---

## 3. Reference Implementation: `GoalsTab.jsx`

```jsx
'use client'

import { useEffect, useState } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { strategicGoalApi } from '../../utils/structureApi'
import GoalsModal from './components/GoalsModal'
import GoalDetailModal from './components/GoalDetailModal'
import { useGoalsTableConfig } from './hooks/useGoalsTableConfig'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

export default function GoalsTab({ companyId }) {
  // 1. Permissions Guard
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-goals')

  // 2. URL State Synchronization
  const {
    page,
    pageSize,
    searchText,
    setSearchText,
    handlePageChange,
    handlePageSizeChange,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
  })

  // 3. Paginated API Data Fetcher
  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchGoals,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return strategicGoalApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to load goals.',
    }
  )

  // 4. Modals and Row Selection
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const detailModal = useModal()

  // 5. Global Deletion & Audit Log Modals setup
  const recordActions = useRecordActions({
    modelName: 'Strategic Goal',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: strategicGoalApi.remove,
    historyApiFn: strategicGoalApi.history,
    modelHistoryApiFn: strategicGoalApi.modelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.title || `#${r.id}`,
  })

  // 6. Fetch triggers
  useEffect(() => {
    if (companyId) {
      fetchGoals(companyId, page, pageSize, activeFilters)
    }
  }, [companyId, page, pageSize, activeFilters, fetchGoals])

  const load = () => fetchGoals(companyId, page, pageSize, activeFilters)

  // 7. Event Callbacks
  const onCreate = () => {
    setSelected(null)
    editModal.show()
  }
  const onEdit = (row) => {
    setSelected(row)
    editModal.show()
  }
  const onViewDetails = (row) => {
    setSelected(row)
    detailModal.show()
  }

  // 8. Table Schema Configuration
  const { columns, actions } = useGoalsTableConfig({
    onView: onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  // 9. Unauthorized view guard
  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Strategic Goals" />
  }

  // 10. Render Layout with Page Guards
  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Strategic Goals"
      message="Checking permissions…"
    >
      <div className="d-flex justify-content-end align-items-center gap-2 mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            disabled={!companyId}
            onClick={onCreate}
          >
            New Strategic Goal
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
          />
        )}
      </div>

      <SmartTableSection
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search strategic goals…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No strategic goals yet."
        selectCompanyText="Select a company first."
      />

      <GoalsModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        record={selected}
        onSuccess={load}
      />

      <GoalDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        goalId={selected?.id}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}
```

---

## 4. Reference Column and Actions Mapping

The `useGoalsTableConfig.js` decouples table cell layout and cell events:

```javascript
import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'

export const useGoalsTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'title',
      label: 'Goal',
      whiteSpace: 'normal',
      width: 240,
      underlineOnHover: true,
      render: (v) => <span className="fw-medium">{v || '—'}</span>,
    },
    {
      key: 'target_metric',
      label: 'Metric',
      render: (v) => v || '—',
    },
    {
      key: 'target_value',
      label: 'Target',
      align: 'end',
      render: (v, r) => (v != null ? `${v}${r.unit ? ` ${r.unit}` : ''}` : '—'),
    },
    {
      key: 'target_date',
      label: 'Target Date',
      align: 'center',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={r.status_display} />,
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
    },
    {
      key: 'edit',
      onClick: onEdit,
    },
    {
      key: 'delete',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onView, onEdit, onDelete, onHistory])

  return {
    columns,
    actions,
  }
}
```

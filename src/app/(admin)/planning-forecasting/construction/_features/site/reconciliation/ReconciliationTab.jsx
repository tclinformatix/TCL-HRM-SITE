'use client'

import { useCallback, useMemo, useState } from 'react'
import { Badge } from 'react-bootstrap'
import { useModal } from '@/hooks/useModalView'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import ReconciliationFilters from './components/ReconciliationFilters'
import useReconciliationTableConfig from './hooks/useReconciliationTableConfig'
import ReconciliationModal from './modals/ReconciliationModal'
import ViewReconciliationModal from './modals/ViewReconciliationModal'
import { materialReconciliationApi } from '../utils/siteApi'

const ReconciliationTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('site-reconciliation')

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    options,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(materialReconciliationApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      responseKey: 'projects',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    // Item options to resolve IDs to display names in list table
    item: {
      dependsOn: 'company',
      apiKey: 'item',
      responseKey: 'key',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.sku})`,
    },
  })

  const optionMaps = useMemo(() => {
    const item = {}
      ; (options.item || []).forEach((o) => {
        item[o.value] = o.label
      })
    return {
      item,
    }
  }, [options])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchListRows,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return materialReconciliationApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load material reconciliations.',
    }
  )

  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [activeRecord, setActiveRecord] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'MaterialReconciliation',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: materialReconciliationApi.remove,
    historyApiFn: materialReconciliationApi.getHistory,
    modelHistoryApiFn: materialReconciliationApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.item_ref || r.boq_code || `#${r.id}`,
  })

  const load = useCallback(() => {
    fetchListRows(companyId, pageNo, pageSize, activeFilters)
  }, [fetchListRows, companyId, pageNo, pageSize, activeFilters])

  const onCreate = () => {
    createModal.show()
  }

  const onEdit = useCallback((row) => {
    setActiveRecord(row)
    editModal.show()
  }, [editModal])

  const onViewDetails = useCallback((row) => {
    setActiveRecord(row)
    viewModal.show()
  }, [viewModal])

  const { columns, actions } = useReconciliationTableConfig({
    onEdit: onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Material Reconciliation" />
  }

  const avgWastage = rows?.length
    ? (rows.reduce((s, r) => s + (Number(r.wastage_pct) || 0), 0) / rows.length).toFixed(2)
    : null

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Material Reconciliation"
      message="Checking permissions…"
    >
      <ReconciliationFilters
        fields={fields}
        filterKeys={['project_code']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={onCreate}
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="d-flex align-items-center mb-2 mt-3">
        <h6 className="mb-0 fw-semibold">
          Material Reconciliation{' '}
          {avgWastage != null && (
            <Badge bg="info" className="ms-2">
              Avg wastage {avgWastage}%
            </Badge>
          )}
        </h6>
      </div>

      <SmartTableSection
        label="Material Reconciliation List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No material reconciliations yet."
        selectCompanyText="Select a company first to view material reconciliations."
      />

      {createModal.open && (
        <ReconciliationModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={companyId}
          onSaved={load}
        />
      )}

      {editModal.open && activeRecord && (
        <ReconciliationModal
          show={editModal.open}
          onHide={editModal.hide}
          companyId={companyId}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewReconciliationModal
          show={viewModal.open}
          onHide={viewModal.hide}
          reconciliationId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default ReconciliationTab

'use client'

import { useCallback, useMemo, useState } from 'react'
import { useModal } from '@/hooks/useModalView'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import NormsFilters from './components/NormsFilters'
import useNormsTableConfig from './hooks/useNormsTableConfig'
import NormsModal from './modals/NormsModal'
import ViewNormModal from './modals/ViewNormModal'
import { productivityNormApi } from '../utils/siteApi'

const NormsTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('site-norm')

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
  } = useDependencyDropdowns(productivityNormApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    is_active: {
      queryParamKey: 'is_active',
      label: 'Status',
      placeholder: 'All Statuses',
      options: [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Inactive' },
      ],
    },
    // Load UOM details so we can resolve UOM IDs to symbols/labels in the table columns
    uom: {
      dependsOn: 'company',
      apiKey: 'uom',
      responseKey: 'uom',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.symbol})`,
    },
  })

  const optionMaps = useMemo(() => {
    const uom = {}
      ; (options.uom || []).forEach((o) => {
        uom[o.value] = o.label
      })
    return {
      uom,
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
      return productivityNormApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        is_active: activeFlts.is_active || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        is_active: activeFilters.is_active || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load productivity norms.',
    }
  )

  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [activeRecord, setActiveRecord] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'ProductivityNorm',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: productivityNormApi.remove,
    historyApiFn: productivityNormApi.getHistory,
    modelHistoryApiFn: productivityNormApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.crew_definition || r.boq_code || `#${r.id}`,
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

  const { columns, actions } = useNormsTableConfig({
    onEdit: onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Productivity Norms" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Productivity Norms"
      message="Checking permissions…"
    >
      <NormsFilters
        fields={fields}
        filterKeys={['is_active']}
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
        <h6 className="mb-0 fw-semibold">Productivity Norms</h6>
      </div>

      <SmartTableSection
        label="Productivity Norms List"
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
        emptyText="No productivity norms yet."
        selectCompanyText="Select a company first to view productivity norms."
      />

      {createModal.open && (
        <NormsModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={companyId}
          onSaved={load}
        />
      )}

      {editModal.open && activeRecord && (
        <NormsModal
          show={editModal.open}
          onHide={editModal.hide}
          companyId={companyId}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewNormModal
          show={viewModal.open}
          onHide={viewModal.hide}
          normId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default NormsTab

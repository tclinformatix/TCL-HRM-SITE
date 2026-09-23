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
import EquipmentFilters from './components/EquipmentFilters'
import useEquipmentTableConfig from './hooks/useEquipmentTableConfig'
import EquipmentModal from './modals/EquipmentModal'
import ViewEquipmentModal from './modals/ViewEquipmentModal'
import { equipmentLogApi } from '../utils/siteApi'

const EquipmentTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')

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
  } = useDependencyDropdowns(equipmentLogApi.getUtils, {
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
    // Resource options to resolve IDs to display names in list table
    resource: {
      dependsOn: 'company',
      apiKey: 'resource',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.code})`,
    },
  })

  const optionMaps = useMemo(() => {
    const resource = {}
    ;(options.resource || []).forEach((o) => {
      resource[o.value] = o.label
    })
    return {
      resource,
    }
  }, [options])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchLogs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return equipmentLogApi.list({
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
      errorMessage: 'Failed to load equipment logs.',
    }
  )

  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [activeRecord, setActiveRecord] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'EquipmentLog',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: equipmentLogApi.remove,
    historyApiFn: equipmentLogApi.getHistory,
    modelHistoryApiFn: equipmentLogApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.log_date || `#${r.id}`,
  })

  const load = useCallback(() => {
    fetchLogs(companyId, pageNo, pageSize, activeFilters)
  }, [fetchLogs, companyId, pageNo, pageSize, activeFilters])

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

  const { columns, actions } = useEquipmentTableConfig({
    onEdit: onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Equipment Logs" />
  }

  const avgUtil = rows?.length
    ? (rows.reduce((s, r) => s + (Number(r.utilisation_pct) || 0), 0) / rows.length).toFixed(1)
    : null

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Equipment Logs"
      message="Checking permissions…"
    >
      <EquipmentFilters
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
          Equipment Logs{' '}
          {avgUtil != null && (
            <Badge bg="info" className="ms-2">
              Avg util {avgUtil}%
            </Badge>
          )}
        </h6>
      </div>

      <SmartTableSection
        label="Equipment Logs List"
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
        emptyText="No equipment logs yet."
        selectCompanyText="Select a company first to view equipment logs."
      />

      {createModal.open && (
        <EquipmentModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={companyId}
          onSaved={load}
        />
      )}

      {editModal.open && activeRecord && (
        <EquipmentModal
          show={editModal.open}
          onHide={editModal.hide}
          companyId={companyId}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewEquipmentModal
          show={viewModal.open}
          onHide={viewModal.hide}
          equipmentId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default EquipmentTab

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
import { businessUnitApi } from '../../utils/structureApi'
import BusinessUnitModal from './components/BusinessUnitModal'
import BusinessUnitDetailModal from './components/BusinessUnitDetailModal'
import { useBusinessUnitsTableConfig } from './hooks/useBusinessUnitsTableConfig'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

export default function BusinessUnitsTab({ companyId }) {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-business-units')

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

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchBusinessUnits,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return businessUnitApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to load business units.',
    }
  )

  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const detailModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Business Unit',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: businessUnitApi.remove,
    historyApiFn: businessUnitApi.history,
    modelHistoryApiFn: businessUnitApi.modelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.name || `#${r.id}`,
  })

  useEffect(() => {
    if (companyId) {
      fetchBusinessUnits(companyId, page, pageSize, activeFilters)
    }
  }, [
    companyId,
    page,
    pageSize,
    activeFilters,
    fetchBusinessUnits,
  ])

  const load = () => fetchBusinessUnits(companyId, page, pageSize, activeFilters)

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

  const { columns, actions } = useBusinessUnitsTableConfig({
    onView: onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Business Units" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Business Units"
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
            New Business Unit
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
        label="Business Units List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search business units…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No business units yet."
        selectCompanyText="Select a company first."
      />

      <BusinessUnitModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        record={selected}
        onSuccess={load}
      />

      <BusinessUnitDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        buId={selected?.id}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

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
import { useGoalsTableConfig } from './hooks/useGoalsTableConfig'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import GoalDetailModal from './components/GoalDetailModal'

export default function GoalsTab({ companyId }) {
  const { loading: permissionsLoading, can } = useModulePermissions('planning-portfolio')
  const {
    pageNo: page,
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

  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const detailModal = useModal()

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

  useEffect(() => {
    if (companyId) {
      fetchGoals(companyId, page, pageSize, activeFilters)
    }
  }, [companyId, page, pageSize, activeFilters, fetchGoals])

  const load = () => fetchGoals(companyId, page, pageSize, activeFilters)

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

  const { columns, actions } = useGoalsTableConfig({
    onView: onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Strategic Goals" />
  }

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
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={onCreate}>
            New Strategic Goal
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
            disabled={!companyId || loading}
          />
        )}
      </div>

      <SmartTableSection
        label="Strategic Goals List"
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

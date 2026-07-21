'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import ReliefFilters from './components/ReliefFilters'
import useReliefTableConfig from './hooks/useReliefTableConfig'
import CreateReliefModal from './modals/CreateReliefModal'
import { wipApi } from '../../../utils/wipApi'

const ReliefTab = ({ project, projectOptions, companyId }) => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('wip-relief')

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
  } = useDependencyDropdowns(wipApi.wipReliefUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
  })

  // Synchronize parent tab project filter selection
  useEffect(() => {
    if (project !== undefined) {
      handleFilterChange('project_code', project)
    }
  }, [project, handleFilterChange])

  const optionMaps = useMemo(() => {
    const trigger_choice = {}
    const status = {}
      ; (options.trigger_choice || []).forEach((o) => {
        trigger_choice[o.value] = o.label
      })
      ; (options.status || []).forEach((o) => {
        status[o.value] = o.label
      })
    return {
      trigger_choice,
      status,
    }
  }, [options])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchReliefs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return wipApi.reliefs({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load WIP relief documents.',
    }
  )

  const createModal = useModal()
  const [loadingViewId, setLoadingViewId] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'WIPReliefDocument',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: wipApi.removeRelief,
    historyApiFn: wipApi.getReliefHistory,
    modelHistoryApiFn: wipApi.getReliefModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.relief_no || `#${r.id}`,
  })

  const load = () => fetchReliefs(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const onViewDetails = useCallback((row) => {
    setLoadingViewId(row.id)
    router.push(`/planning-forecasting/construction/wip-relief/${row.id}?company_id=${companyId}`)
  }, [router, companyId])

  const { columns, actions } = useReliefTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    loadingViewId,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="WIP Relief Documents" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="WIP Relief Documents"
      message="Checking permissions…"
    >
      <ReliefFilters
        fields={fields}
        filterKeys={['project_code', 'status']}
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

      <SmartTableSection
        label="Relief Documents List"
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
        emptyText="No relief documents yet."
        selectCompanyText="Select a company first to view relief documents."
      />

      <CreateReliefModal
        show={createModal.open}
        onHide={createModal.hide}
        project={project}
        projectOptions={projectOptions}
        companyId={companyId}
        onSaved={(newRecordId) => {
          if (newRecordId) {
            router.push(`/planning-forecasting/construction/wip-relief/${newRecordId}?company_id=${companyId}`)
          } else {
            load()
          }
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default ReliefTab

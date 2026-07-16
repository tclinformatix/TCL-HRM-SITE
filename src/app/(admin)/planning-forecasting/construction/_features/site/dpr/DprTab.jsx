'use client'

import { useCallback, useMemo, useState } from 'react'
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
import DprFilters from './components/DprFilters'
import useDprTableConfig from './hooks/useDprTableConfig'
import CreateDprModal from './modals/CreateDprModal'
import { dprApi } from '../utils/siteApi'

const DprTab = ({ companyId }) => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('site-daily-progress')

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
  } = useDependencyDropdowns(dprApi.getUtils, {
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

  const optionMaps = useMemo(() => {
    const weather_choice = {}
    const status = {}
    ;(options.weather_choice || []).forEach((o) => {
      weather_choice[o.value] = o.label
    })
    ;(options.status || []).forEach((o) => {
      status[o.value] = o.label
    })
    return {
      weather_choice,
      status,
    }
  }, [options])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchDPRs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return dprApi.list({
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
      errorMessage: 'Failed to load daily progress reports.',
    }
  )

  const createModal = useModal()
  const [loadingViewId, setLoadingViewId] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'DailyProgressReport',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: dprApi.remove,
    historyApiFn: dprApi.getHistory,
    modelHistoryApiFn: dprApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.report_date || `#${r.id}`,
  })

  const load = () => fetchDPRs(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const onViewDetails = useCallback((row) => {
    setLoadingViewId(row.id)
    router.push(`/planning-forecasting/construction/daily-progress/${row.id}`)
  }, [router])

  const { columns, actions } = useDprTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    loadingViewId,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Daily Progress Reports" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Daily Progress Reports"
      message="Checking permissions…"
    >
      <DprFilters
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
        label="DPRs List"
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
        emptyText="No daily progress reports yet."
        selectCompanyText="Select a company first to view daily progress reports."
      />

      <CreateDprModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={(newRecord) => {
          if (newRecord?.id) {
            router.push(`/planning-forecasting/construction/daily-progress/${newRecord.id}`)
          } else {
            load()
          }
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default DprTab

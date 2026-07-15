'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { showToast } from '@/utils/toast'

// Feature components & hooks
import RevRecFilters from './components/RevRecFilters'
import useRevRecTableConfig from './hooks/useRevRecTableConfig'
import RevRecModal from './modals/RevRecModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { revenueRecognitionApi } from '../../../utils/constructionApi'

const RevRecTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('billing-revrec', [
    'view',
    'create',
    'update',
    'delete',
    'post',
    'audit-view',
    'audit-view-model',
  ])
  const router = useRouter()
  const createModal = useModal()
  const [loadingViewId, setLoadingViewId] = useState(null)
  const [acting, setActing] = useState(false)

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    optionMaps,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(revenueRecognitionApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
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

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchRuns,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return revenueRecognitionApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        contract: activeFlts.contract || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        contract: activeFilters.contract || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: true,
      passAsObject: false,
      errorMessage: 'Failed to load revenue recognition runs.',
    }
  )

  const load = () => {
    fetchRuns(companyId, pageNo, pageSize, activeFilters)
  }

  const recordActions = useRecordActions({
    modelName: 'RevenueRecognitionRun',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: revenueRecognitionApi.remove,
    historyApiFn: revenueRecognitionApi.getHistory,
    modelHistoryApiFn: revenueRecognitionApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.run_no || `#${r.id}`,
  })

  const handleView = (row) => {
    setLoadingViewId(row.id)
    router.push(`/planning-forecasting/construction/revrec/${row.id}`)
  }

  const handlePost = async (row) => {
    setActing(true)
    try {
      await revenueRecognitionApi.post(row.id)
      showToast('Revenue recognition run posted successfully.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to post run.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleReverse = async (row) => {
    setActing(true)
    try {
      await revenueRecognitionApi.reverse(row.id)
      showToast('Revenue recognition run reversed successfully.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to reverse run.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const { columns, actions } = useRevRecTableConfig({
    onPost: handlePost,
    onReverse: handleReverse,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onView: handleView,
    loadingViewId,
    can,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="POC Revenue" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading || acting}
      subName="Planning & Forecasting"
      title="POC Revenue"
      message={permissionsLoading ? 'Checking permissions…' : 'Processing action…'}
    >
      <RevRecFilters
        fields={fields}
        filterKeys={['contract', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="mt-3">
        <SmartTableSection
          label="POC Revenue Recognition Runs"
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
          emptyText="No recognition runs recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No recognition runs found.'}
          onRowClick={(row) => {
            handleView(row)
          }}
        />
      </div>

      <RevRecModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={() => {
          load()
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default RevRecTab

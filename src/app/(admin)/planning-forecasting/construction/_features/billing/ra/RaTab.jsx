'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'

// Feature components & hooks
import RaFilters from './components/RaFilters'
import useRaTableConfig from './hooks/useRaTableConfig'
import CreateRaModal from './modals/CreateRaModal'
import PayRaModal from './modals/PayRaModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { raBillApi } from '../../../utils/constructionApi'

const RaTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-billing', [
    'view',
    'create',
    'update',
    'delete',
    'post',
    'certify',
    'audit-view',
    'audit-view-model',
  ])
  const router = useRouter()
  const createModal = useModal()
  const payModal = useModal()

  const [viewingDetails, setViewingDetails] = useState(null)
  const [loadingViewId, setLoadingViewId] = useState(null)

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
  } = useDependencyDropdowns(raBillApi.getUtils, {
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
      labelKey: 'project_name',
    },
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'package',
      label: 'Subcontract Package',
      valueKey: 'id',
      labelKey: (p) => `${p.package_no} — ${p.title || ''}`,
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
    fetchList: fetchRaBills,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return raBillApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        package: activeFlts.package || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        package: activeFilters.package || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: true,
      passAsObject: false,
      errorMessage: 'Failed to load Subcontractor RA Bills.',
    }
  )

  const load = () => {
    fetchRaBills(companyId, pageNo, pageSize, activeFilters)
  }

  const recordActions = useRecordActions({
    modelName: 'SubcontractorRABill',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: raBillApi.remove,
    historyApiFn: raBillApi.getHistory,
    modelHistoryApiFn: raBillApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.ra_no || `#${r.id}`,
  })

  const handleView = (row) => {
    setLoadingViewId(row.id)
    router.push(`/planning-forecasting/construction/ra/${row.id}`)
  }

  const handlePay = (row) => {
    setViewingDetails(row)
    payModal.show()
  }

  const { columns, actions } = useRaTableConfig({
    onPay: handlePay,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onView: handleView,
    loadingViewId,
    can,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Subcontractor RA" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Subcontractor RA"
      message="Checking permissions…"
    >
      <RaFilters
        fields={fields}
        filterKeys={['project_code', 'package', 'status']}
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
          label="Subcontractor RA Bills"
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
          emptyText="No Subcontractor RA Bills recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No RA Bills found.'}
          onRowClick={(row) => {
            handleView(row)
          }}
        />
      </div>

      <CreateRaModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={(id) => {
          load()
          if (id) {
            handleView({ id })
          }
        }}
      />

      <PayRaModal
        show={payModal.open}
        onHide={() => {
          payModal.hide()
          setViewingDetails(null)
        }}
        companyId={companyId}
        ra={viewingDetails}
        onSaved={() => {
          load()
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default RaTab

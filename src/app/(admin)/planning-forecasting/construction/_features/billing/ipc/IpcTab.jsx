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
import IpcFilters from './components/IpcFilters'
import useIpcTableConfig from './hooks/useIpcTableConfig'
import CreateIpcModal from './modals/CreateIpcModal'
import PostReceiptModal from './modals/PostReceiptModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { ipcApi } from '../../../utils/constructionApi'
import { formatMoney } from '@/utils/numberFormatter'

const IpcTab = ({ companyId }) => {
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
  const receiptModal = useModal()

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
  } = useDependencyDropdowns(ipcApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      label: 'Contract',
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
    fetchList: fetchIpcs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return ipcApi.list({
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
      errorMessage: 'Failed to load IPCs.',
    }
  )

  const load = () => {
    fetchIpcs(companyId, pageNo, pageSize, activeFilters)
  }

  const recordActions = useRecordActions({
    modelName: 'InterimPaymentCertificate',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: ipcApi.remove,
    historyApiFn: ipcApi.getHistory,
    modelHistoryApiFn: ipcApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.ipc_no || `#${r.id}`,
  })

  const handleView = (row) => {
    setLoadingViewId(row.id)
    router.push(`/planning-forecasting/construction/ipc/${row.id}`)
  }

  const handlePostReceipt = (row) => {
    setViewingDetails(row)
    receiptModal.show()
  }

  const { columns, actions } = useIpcTableConfig({
    onPostReceipt: handlePostReceipt,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onView: handleView,
    loadingViewId,
    can,
    optionMaps,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Client IPC" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Client IPC"
      message="Checking permissions…"
    >
      <IpcFilters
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
          label="Interim Payment Certificates (IPC)"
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
          emptyText="No IPCs recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No IPCs found.'}
          onRowClick={(row) => {
            handleView(row)
          }}
        />
      </div>

      <CreateIpcModal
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

      <PostReceiptModal
        show={receiptModal.open}
        onHide={() => {
          receiptModal.hide()
          setViewingDetails(null)
        }}
        companyId={companyId}
        ipc={viewingDetails}
        onSaved={() => {
          load()
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export const Amount = ({ label, value, sign = '', bold = false }) => {
  return (
    <div className={`d-flex justify-content-between align-items-center py-1 ${bold ? 'fw-bold border-top pt-2' : ''}`}>
      <span className="text-muted small">{label}</span>
      <span className="font-monospace">
        {sign && `${sign}`}
        {value != null ? formatMoney(value) : '—'}
      </span>
    </div>
  )
}

export default IpcTab

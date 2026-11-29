'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { raisedRequisitionApi } from './utils/raisedRequisitionApi'
import RaisedRequisitionFilters from './components/RaisedRequisitionFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import RaisedRequisitionEditModal from './modals/RaisedRequisitionEditModal'
import RaiseRequisitionModal from './modals/RaiseRequisitionModal'
import { useRaisedRequisitionTableConfig } from './hooks/useRaisedRequisitionTableConfig'
import RaisedRequisitionStats from './components/RaisedRequisitionStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import useUtilsOptions from '@/hooks/useUtilsOptions'

const FEATURE_NAME = 'raised-requisitions-for-purchase'

const RaisedRequisitionsPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can: raisedPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const can = useMemo(
    () => ({
      create: raisedPermissions.create,
      update: raisedPermissions.update,
      delete: raisedPermissions.delete,
      auditView: raisedPermissions.auditView,
      auditViewModel: raisedPermissions.auditViewModel,
    }),
    [raisedPermissions]
  )

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const {
    initLoading,
    companies = [],
    raised_for_po_status: rawStatuses = {},
  } = useModuleUtils(
    raisedRequisitionApi.getUtils,
    {
      companies: [],
      raised_for_po_status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load Raised Requisition options',
      useParamsObject: true,
    }
  )

  // Approved requisitions: paginated + server-searchable (requisition-raised-for-po/utils `requisitions`)
  const requisitionField = useUtilsOptions(raisedRequisitionApi.getUtils, 'requisitions', {
    params: { company_id: company }, enabled: !!company, labelKey: 'requisition_no',
  })

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const requisitionOptions = requisitionField.options
  const statusOptions = useOpt(rawStatuses)

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status', 'requisition', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // 4. Fetch Paginated List
  const fetchRaisedList = useCallback(async (companyId, size, pageNum, filters) => {
    return raisedRequisitionApi.list(companyId, size, pageNum, filters)
  }, [])

  const [statistics, setStatistics] = useState(null)
  const [showStats, setShowStats] = useState(false)

  const {
    dataList: raisedRequisitions,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchRaisedRequisitions,
  } = useFetchList(fetchRaisedList, {
    errorMessage: 'Failed to fetch raised requisitions.',
    mapData: (data) => {
      setStatistics(data?.statistics || null)
      return data?.results || []
    }
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchRaisedRequisitions(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRaisedRequisitions, initLoading])

  // Modals & Record Actions Setup
  const raiseModal = useModal()
  const editModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Raised Requisition',
    basePath: '/procurement-management/raised-requisitions-for-purchase',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    deleteApiFn: raisedRequisitionApi.delete,
    historyApiFn: raisedRequisitionApi.getStatusHistory,
    modelHistoryApiFn: raisedRequisitionApi.getHistory,
    recordLabel: (row) => row?.requisition_no_display || row?.raise_no || 'Raised Requisition',
    onDeleteSuccess: () => {
      fetchRaisedRequisitions(company, pageNo, pageSize, activeFilters)
    },
  })

  const [raising, setRaising] = useState(false)
  const [raiseError, setRaiseError] = useState('')

  const handleRaiseRequisition = useCallback(
    async (payload) => {
      setRaising(true)
      setRaiseError('')
      try {
        const response = await raisedRequisitionApi.create(payload)
        const newId = response?.id
        raiseModal.hide()
        showToast('Requisition raised successfully.', 'success')
        if (newId) {
          router.push(`/procurement-management/raised-requisitions-for-purchase/${newId}?company_id=${company}`)
        } else {
          fetchRaisedRequisitions(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        setRaiseError(err.message || 'Failed to raise requisition.')
      } finally {
        setRaising(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchRaisedRequisitions, router, raiseModal]
  )

  const [editing, setEditing] = useState(false)
  const [editError, setEditError] = useState('')

  const handleSaveRemarks = useCallback(
    async (payload) => {
      if (!recordActions.selectedRecord?.id) return
      setEditing(true)
      setEditError('')
      try {
        await raisedRequisitionApi.update(recordActions.selectedRecord.id, payload)
        editModal.hide()
        recordActions.setSelectedRecord(null)
        showToast('Remarks updated successfully.', 'success')
        fetchRaisedRequisitions(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        setEditError(err.message || 'Failed to update remarks.')
      } finally {
        setEditing(false)
      }
    },
    [recordActions, company, pageNo, pageSize, activeFilters, fetchRaisedRequisitions, editModal]
  )

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/raised-requisitions-for-purchase/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  const { columns, actions } = useRaisedRequisitionTableConfig({
    setSelectedRecord: recordActions.setSelectedRecord,
    setShowDeleteModal: recordActions.deleteConfirmModal.show,
    recordHistory: recordActions.recordHistoryModal,
    onView: handleViewDetails,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Procurement Management"
        title="Raised Requisitions For Purchase"
      >
        <PageTitle title="Raised Requisitions For Purchase" />

        <Row>
          <Col xl={12}>
            <RaisedRequisitionFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              requisitionOptions={requisitionOptions}
              requisitionDropdown={requisitionField.dropdownProps}
              statusOptions={statusOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              onClearFilters={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              onCreateClick={raiseModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats(!showStats)}
                />
              }
            />

            <RaisedRequisitionStats
              stats={statistics}
              show={showStats}
              onToggle={() => setShowStats(!showStats)}
              onClose={() => setShowStats(false)}
              onStatusClick={(statusKey) => handleFilterChange('status', statusKey)}
            />

            <SmartTableSection
              title="All Raised Requisitions"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={raisedRequisitions}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Raised Requisition No, Project, Project Code…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleViewDetails}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Raised Requisitions Found."
              selectCompanyText="Select A Company To Load Raised Requisitions."
            />
          </Col>
        </Row>

        <RaiseRequisitionModal
          show={raiseModal.open}
          onHide={() => {
            raiseModal.hide()
            setRaiseError('')
          }}
          onSave={handleRaiseRequisition}
          companyId={company}
          requisitionOptions={requisitionOptions}
          requisitionDropdown={requisitionField.dropdownProps}
          submitting={raising}
          error={raiseError}
        />

        <RaisedRequisitionEditModal
          show={editModal.open}
          onHide={() => {
            editModal.hide()
            recordActions.setSelectedRecord(null)
            setEditError('')
          }}
          onSave={handleSaveRemarks}
          record={recordActions.selectedRecord}
          submitting={editing}
          error={editError}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RaisedRequisitionsPage

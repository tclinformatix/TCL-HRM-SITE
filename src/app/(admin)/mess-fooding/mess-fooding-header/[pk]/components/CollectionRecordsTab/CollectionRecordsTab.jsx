'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'

import SmartTableSection from '@/components/table/SmartTableSection'
import BulkUploadModal from '@/components/ui/BulkUploadModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

import { messFoodingDebitedApi } from '@/app/(admin)/mess-fooding/mess-fooding-collection/utils/messFoodingCollectionApi'
import CreateMessFoodingDebitedModal from '@/app/(admin)/mess-fooding/mess-fooding-collection/modals/CreateMessFoodingDebitedModal'
import EditMessFoodingDebitedModal from '@/app/(admin)/mess-fooding/mess-fooding-collection/modals/EditMessFoodingDebitedModal'
import { useCollectionRecordsTableConfig } from './useCollectionRecordsTableConfig'

const FEATURE_NAME = 'mess-fooding-collection'

export default function CollectionRecordsTab({
  headerPk,
  companyId,
  payPeriodInfo,
  periodStartDate,
  periodEndDate,
  effectiveCanUpdate = true,
  headerRecord,
  companies = [],
  payPeriodOptions = [],
  onSummaryStatsChange,
  onDataMutated,
}) {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // URL query filter parameters
  const pageParam = Number(searchParams.get('page')) || 1
  const pageSizeParam = Number(searchParams.get('page_size')) || 20
  const searchParam = searchParams.get('search') || ''
  const startDateParam = searchParams.get('start_date') || ''
  const endDateParam = searchParams.get('end_date') || ''

  // 1. Module RBAC Permissions
  const { can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'bulk_upload',
    'bulk-upload',
    'export',
  ])

  // 2. Data State
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
    previousPage: false,
    nextPage: false,
  })

  // 3. Modals & Action State
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [submittingCreate, setSubmittingCreate] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const createModal = useModal()
  const editModal = useModal()

  // Bulk Upload State
  const bulkUploadModal = useModal()
  const [uploadingBulk, setUploadingBulk] = useState(false)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)

  // 4. Load Records
  const loadData = useCallback(async () => {
    if (!headerPk || !can?.view || !companyId) return
    setLoading(true)
    try {
      const res = await messFoodingDebitedApi.get({
        company_id: companyId,
        mess_fooding_header_id: headerPk,
        pay_period_id: payPeriodInfo?.id,
        page: pageParam,
        page_size: pageSizeParam,
        search: searchParam || undefined,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      })

      const results = Array.isArray(res) ? res : res?.results || []
      const totalRecords = res?.count ?? (Array.isArray(res) ? res.length : (results?.length || 0))
      const currentPage = Number(res?.current_page || pageParam || 1)
      const pageSize = Number(res?.page_size || pageSizeParam || 20)
      const totalPage = Number(res?.total_pages || res?.total_page || 1)
      const previousPage = Boolean(res?.previous)
      const nextPage = Boolean(res?.next)

      setRecords(results)
      setPagination({
        currentPage,
        totalPage,
        totalPages: totalPage,
        totalRecords,
        previousPage,
        nextPage,
        pageSize,
      })

      if (onSummaryStatsChange) {
        onSummaryStatsChange({
          credited: res?.grand_total_credited || 0,
          debited: res?.grand_total_debited || 0,
          collected: res?.grand_total_collected_by_payroll || 0,
          canUpdate: Boolean(res?.can_update),
          canSubmitHeader: Boolean(res?.can_submit_header),
          canFinalizeHeader: Boolean(res?.can_finalize_header),
          totalRecords,
        })
      }
    } catch (err) {
      console.error('[CollectionRecordsTab] Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [
    headerPk,
    can?.view,
    companyId,
    payPeriodInfo?.id,
    pageParam,
    pageSizeParam,
    searchParam,
    startDateParam,
    endDateParam,
    onSummaryStatsChange,
  ])

  useEffect(() => {
    loadData()
  }, [loadData])

  // 5. Record Actions Orchestrator (Delete, Row History & Model History Modals)
  const recordActions = useRecordActions({
    deleteApiFn: messFoodingDebitedApi.delete,
    historyApiFn: messFoodingDebitedApi.getHistory,
    modelHistoryApiFn: () =>
      messFoodingDebitedApi.getModelHistory({
        company_id: companyId,
        mess_fooding_header_id: headerPk,
      }),
    onDeleteSuccess: () => {
      loadData()
      onDataMutated?.()
    },
    modelName: 'Debited Record',
  })

  // 6. Table Configuration Hook
  const { columns, actions } = useCollectionRecordsTableConfig({
    can,
    canUpdate: effectiveCanUpdate,
    onEdit: (row) => {
      setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.openDelete,
    onHistory: recordActions.openHistory,
  })

  // 7. Modal Handlers
  const handleCreate = async (payload) => {
    setSubmittingCreate(true)
    try {
      await messFoodingDebitedApi.create(payload)
      showToast('Debited record added successfully.', 'success')
      await loadData()
      onDataMutated?.()
    } catch (err) {
      showToast(err.message || 'Failed to add debited record.', 'danger')
      throw err
    } finally {
      setSubmittingCreate(false)
    }
  }

  const handleUpdate = async (payload) => {
    const recordId = selectedRecord?.pk || selectedRecord?.id
    if (!recordId) return
    setSubmittingEdit(true)
    try {
      await messFoodingDebitedApi.update(recordId, payload)
      showToast('Debited record updated successfully.', 'success')
      editModal.hide()
      setSelectedRecord(null)
      await loadData()
      onDataMutated?.()
    } catch (err) {
      showToast(err.message || 'Failed to update debited record.', 'danger')
    } finally {
      setSubmittingEdit(false)
    }
  }

  // Bulk Upload & Download Template Handlers
  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true)
    try {
      await messFoodingDebitedApi.bulkDownloadTemplate({
        company_id: companyId,
        pay_period_id: payPeriodInfo?.id,
        mess_fooding_header_id: headerPk,
      })
      showToast('Template downloaded successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to download template.', 'danger')
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleBulkUpload = async (file) => {
    setUploadingBulk(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('company_id', companyId)
      formData.append('pay_period_id', payPeriodInfo?.id)
      formData.append('mess_fooding_header_id', headerPk)

      await messFoodingDebitedApi.bulkUpload(formData)
      showToast('Debited records imported successfully.', 'success')
      bulkUploadModal.hide()
      await loadData()
      onDataMutated?.()
    } catch (err) {
      showToast(err.message || 'Failed to import records.', 'danger')
    } finally {
      setUploadingBulk(false)
    }
  }

  // Applied filters list for FilterContainer
  const appliedFilters = useMemo(() => {
    const list = []
    if (startDateParam) list.push({ key: 'start_date', label: 'Start Date', value: startDateParam })
    if (endDateParam) list.push({ key: 'end_date', label: 'End Date', value: endDateParam })
    if (searchParam) list.push({ key: 'search', label: 'Search', value: searchParam })
    return list
  }, [startDateParam, endDateParam, searchParam])

  const handleRemoveFilter = useCallback(
    (key) => {
      patchUrl({}, [key, 'page'])
    },
    [patchUrl],
  )

  if (!can?.view) {
    return null
  }

  return (
    <>
      {/* Standard ERP Filter Container & Action Drawer */}
      <FilterContainer
        activeFilterCount={appliedFilters.length}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
        onClearFilters={() => patchUrl({}, ['start_date', 'end_date', 'search', 'page'])}
        defaultCollapsed={false}
        collapsible={true}
      >
        <Row className="g-2">
          <Col xs={12} sm={6} md={3}>
            <UniversalDatePicker
              label="Start Date"
              placeholder="Start Date"
              value={startDateParam}
              min={periodStartDate}
              max={endDateParam || periodEndDate}
              defaultViewDate={periodStartDate}
              onChange={(e) => {
                const val = e.target.value
                if (val && endDateParam && val > endDateParam) {
                  showToast('Start date cannot be after end date.', 'warning')
                  return
                }
                if (val && periodStartDate && val < periodStartDate) {
                  showToast('Start date cannot be before pay period start.', 'warning')
                  return
                }
                patchUrl({ start_date: val, page: '1' })
              }}
            />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <UniversalDatePicker
              label="End Date"
              placeholder="End Date"
              value={endDateParam}
              min={startDateParam || periodStartDate}
              max={periodEndDate}
              defaultViewDate={startDateParam || periodStartDate || periodEndDate}
              onChange={(e) => {
                const val = e.target.value
                if (val && startDateParam && val < startDateParam) {
                  showToast('End date cannot be before start date.', 'warning')
                  return
                }
                if (val && periodEndDate && val > periodEndDate) {
                  showToast('End date cannot be after pay period end.', 'warning')
                  return
                }
                patchUrl({ end_date: val, page: '1' })
              }}
            />
          </Col>
        </Row>
        <Row className="mt-2">
          <Col xs={12}>
            <FilterActionButtons
              showCreate={can.create && effectiveCanUpdate}
              onCreate={createModal.show}
              createLabel="Add Collection Record"
              showHistory={Boolean(
                can.auditView ||
                can['audit-view'] ||
                can.auditViewModel ||
                can['audit-view-model']
              )}
              onHistory={recordActions.modelHistoryModal.show}
              showReset={Boolean(startDateParam || endDateParam || searchParam)}
              onReset={() => patchUrl({}, ['start_date', 'end_date', 'search', 'page'])}
            >
              {/* Secondary actions placed inside the More Actions Drawer */}
              {(can.bulk_upload || can['bulk-upload']) && effectiveCanUpdate && (
                <AppButton
                  variant="soft-primary"
                  pill
                  icon="solar:upload-track-broken"
                  style={{ height: '34px' }}
                  onClick={bulkUploadModal.show}
                >
                  Bulk Upload
                </AppButton>
              )}
            </FilterActionButtons>
          </Col>
        </Row>
      </FilterContainer>

      {/* Main Table */}
      <SmartTableSection
        title="Collection Records"
        icon="solar:users-group-two-rounded-broken"
        data={records}
        columns={columns}
        actions={actions}
        loading={loading}
        pagination={pagination}
        pageSize={pageSizeParam}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        searchable
        searchText={searchParam}
        onSearchChange={(v) => patchUrl({ search: v, page: '1' })}
        totalRecords={pagination.totalRecords}
      />

      {/* Create Debited Record Modal */}
      {can?.create && (
        <CreateMessFoodingDebitedModal
          show={createModal.open}
          onHide={() => {
            createModal.hide()
            loadData()
          }}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={companyId}
          initialHeader={headerPk}
          initialPayPeriod={payPeriodInfo?.id}
          payPeriodOptions={payPeriodOptions}
          initialDate={startDateParam || ''}
          submitting={submittingCreate}
        />
      )}

      {/* Edit Debited Record Modal */}
      {can?.update && (
        <EditMessFoodingDebitedModal
          show={editModal.open}
          onHide={() => {
            editModal.hide()
            setSelectedRecord(null)
          }}
          onSubmit={handleUpdate}
          record={selectedRecord}
          headerRecord={headerRecord}
          payPeriod={{ ...payPeriodInfo, start_date: periodStartDate, end_date: periodEndDate }}
          submitting={submittingEdit}
        />
      )}

      {/* Bulk Upload Modal */}
      {(can.bulk_upload || can['bulk-upload']) && (
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          onDownloadTemplate={handleDownloadTemplate}
          onUpload={handleBulkUpload}
          submitting={uploadingBulk}
          downloading={downloadingTemplate}
          title="Bulk Upload Debited Records"
          step1Description={`Download the Excel template for ${payPeriodInfo?.period_name || 'this period'}, fill in employee IDs and meal deduction amounts, then upload it.`}
        />
      )}

      {/* Record Action Modals (Delete confirmation & Row history) */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'

import SmartTableSection from '@/components/table/SmartTableSection'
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

import { messFoodingDisbursementApi } from '@/app/(admin)/mess-fooding/mess-fooding-disbursement/utils/messFoodingDisbursementApi'
import CreateMessFoodingDisbursementModal from '@/app/(admin)/mess-fooding/mess-fooding-disbursement/modals/CreateMessFoodingDisbursementModal'
import EditMessFoodingDisbursementModal from '@/app/(admin)/mess-fooding/mess-fooding-disbursement/modals/EditMessFoodingDisbursementModal'
import { useDisbursementsTableConfig } from './useDisbursementsTableConfig'

const FEATURE_NAME = 'mess-fooding-disbursement'

export default function DisbursementsTab({
  headerPk,
  companyId,
  payPeriodInfo,
  periodStartDate,
  periodEndDate,
  effectiveCanUpdate = true,
  headerRecord,
  companies = [],
  onTotalCountChange,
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

  const loadData = useCallback(async () => {
    if (!headerPk || !can?.view || !companyId) return
    setLoading(true)
    try {
      const res = await messFoodingDisbursementApi.get({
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

      if (onTotalCountChange) {
        onTotalCountChange(totalRecords)
      }
    } catch (err) {
      console.error('[DisbursementsTab] Fetch error:', err)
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
    onTotalCountChange,
  ])

  useEffect(() => {
    loadData()
  }, [loadData])

  // 5. Record Actions Orchestrator (Delete, Row History & Model History Modals)
  const recordActions = useRecordActions({
    deleteApiFn: messFoodingDisbursementApi.delete,
    historyApiFn: messFoodingDisbursementApi.getHistory,
    modelHistoryApiFn: () =>
      messFoodingDisbursementApi.getModelHistory({
        company_id: companyId,
        mess_fooding_header_id: headerPk,
      }),
    onDeleteSuccess: () => {
      loadData()
      onDataMutated?.()
    },
    modelName: 'Disbursement',
  })

  // 6. Table Configuration Hook
  const { columns, actions } = useDisbursementsTableConfig({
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
      await messFoodingDisbursementApi.create(payload)
      showToast('Disbursement added successfully.', 'success')
      createModal.hide()
      await loadData()
      onDataMutated?.()
    } catch (err) {
      showToast(err.message || 'Failed to add disbursement.', 'danger')
    } finally {
      setSubmittingCreate(false)
    }
  }

  const handleUpdate = async (payload) => {
    const recordId = selectedRecord?.pk || selectedRecord?.id
    if (!recordId) return
    setSubmittingEdit(true)
    try {
      await messFoodingDisbursementApi.update(recordId, payload)
      showToast('Disbursement updated successfully.', 'success')
      editModal.hide()
      setSelectedRecord(null)
      await loadData()
      onDataMutated?.()
    } catch (err) {
      showToast(err.message || 'Failed to update disbursement.', 'danger')
    } finally {
      setSubmittingEdit(false)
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
              createLabel="Add Disbursement"
              showHistory={Boolean(
                can.auditView ||
                can['audit-view'] ||
                can.auditViewModel ||
                can['audit-view-model']
              )}
              onHistory={recordActions.modelHistoryModal.show}
              showReset={Boolean(startDateParam || endDateParam || searchParam)}
              onReset={() => patchUrl({}, ['start_date', 'end_date', 'search', 'page'])}
            />
          </Col>
        </Row>
      </FilterContainer>

      {/* Main Table */}
      <SmartTableSection
        title="Disbursements (Credited)"
        icon="solar:wallet-money-broken"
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

      {/* Create Disbursement Modal */}
      {can?.create && (
        <CreateMessFoodingDisbursementModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={companyId}
          initialHeader={headerPk}
          initialDate={startDateParam || ''}
          payPeriod={{ ...payPeriodInfo, start_date: periodStartDate, end_date: periodEndDate }}
          submitting={submittingCreate}
        />
      )}

      {/* Edit Disbursement Modal */}
      {can?.update && (
        <EditMessFoodingDisbursementModal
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

      {/* Record Action Modals (Delete confirmation & Row history) */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

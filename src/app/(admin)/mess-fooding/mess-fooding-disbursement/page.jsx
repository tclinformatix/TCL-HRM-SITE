'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'
import StatusBadge from '@/components/ui/StatusBadge'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

// Module imports
import { messFoodingDisbursementApi } from './utils/messFoodingDisbursementApi'
import MessFoodingDisbursementFilters from './components/MessFoodingDisbursementFilters'
import { useMessFoodingDisbursementTableConfig } from './hooks/useMessFoodingDisbursementTableConfig'
import CreateMessFoodingDisbursementModal from './modals/CreateMessFoodingDisbursementModal'
import EditMessFoodingDisbursementModal from './modals/EditMessFoodingDisbursementModal'

const FEATURE_NAME = 'mess-fooding-disbursement'

const MessFoodingDisbursementPage = () => {
  const router = useRouter()
  const patchUrl = useUrlFilter()

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  // 2. Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await messFoodingDisbursementApi.getUtils({ static: 'true' })
    return res?.companies || []
  })

  // 3. Cascading Dropdown Config & Dependency Hook
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: company,
        queryParamKey: 'company_id',
      },
      pay_period: {
        dependsOn: 'company',
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        pageParam: 'payperiods_page',
        label: 'Pay Period',
        placeholder: 'Select Pay Period',
        valueKey: 'id',
        labelKey: (item) => item.period_name,
      },
      mess_fooding_header: {
        dependsOn: 'company',
        optionalDependsOn: 'pay_period',
        apiKey: 'mess_fooding_header',
        queryParamKey: 'mess_fooding_header_id',
        responseKey: 'mess_fooding_header',
        label: 'Mess Fooding Header',
        valueKey: 'id',
        labelKey: (item) => {
          const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
          const period = item.pay_period__period_name || item.pay_period_name || ''
          const status = item.status ? ` [${item.status}]` : ''
          if (loc && period) return `${loc} - ${period}${status}`
          return loc || period || `Header #${item.id || item.pk}`
        },
      },
      location: {
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
        label: 'Location',
        valueKey: 'id',
        labelKey: (item) => (item.location_code ? `${item.location_code} - ${item.name}` : item.name),
      },
      start_date: {
        queryParamKey: 'start_date',
        label: 'Start Date',
        isStatic: true,
      },
      end_date: {
        queryParamKey: 'end_date',
        label: 'End Date',
        isStatic: true,
      },
    }),
    [company],
  )

  const {
    options,
    fields,
    activeFilters,
    appliedFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageSize,
    pageNo,
  } = useDependencyDropdowns(messFoodingDisbursementApi.getUtils, dropdownConfig, {
    defaultPageSize: 20,
    syncUrl: true,
  })

  // Auto-select current month's pay period when options are available and pay_period_id is not set or invalid
  useEffect(() => {
    const payPeriodOpts = options?.pay_period || []
    if (!company || payPeriodOpts.length === 0) return

    const currentSelected = activeFilters?.pay_period_id
    const exists = payPeriodOpts.some((p) => String(p.value) === String(currentSelected))

    if (!currentSelected || !exists) {
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() // 0-11
      const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const currentMonthName = now.toLocaleString('en-US', { month: 'long' }).toLowerCase()
      const currentMonthYearName = `${currentMonthName} ${currentYear}`.toLowerCase()

      const matched =
        payPeriodOpts.find((p) => {
          if (p.start_date && p.end_date && todayStr >= p.start_date && todayStr <= p.end_date) return true
          const label = (p.period_name || p.label || '').toLowerCase()
          if (label === currentMonthYearName || label.includes(currentMonthYearName)) return true
          if (label.includes(currentMonthName) && label.includes(String(currentYear))) return true
          return false
        }) || payPeriodOpts[0]

      if (matched?.value) {
        const patchData = {
          pay_period_id: String(matched.value),
        }
        if (matched.start_date) patchData.start_date = matched.start_date
        if (matched.end_date) patchData.end_date = matched.end_date
        patchUrl(patchData)
      }
    }
  }, [options?.pay_period, company, activeFilters?.pay_period_id, patchUrl])

  // Track last synced pay period to prevent overwriting manual start_date / end_date adjustments
  const lastSyncedPayPeriodRef = React.useRef(null)

  // Auto-sync start_date and end_date ONLY when pay_period_id changes
  useEffect(() => {
    const payPeriodOpts = options?.pay_period || []
    const currentSelected = activeFilters?.pay_period_id
    if (!currentSelected || payPeriodOpts.length === 0) return

    if (lastSyncedPayPeriodRef.current !== currentSelected) {
      lastSyncedPayPeriodRef.current = currentSelected
      const selectedPeriod = payPeriodOpts.find((p) => String(p.value) === String(currentSelected))
      if (selectedPeriod?.start_date && selectedPeriod?.end_date) {
        patchUrl({
          start_date: selectedPeriod.start_date,
          end_date: selectedPeriod.end_date,
        })
      }
    }
  }, [options?.pay_period, activeFilters?.pay_period_id, patchUrl])

  // Custom filter change handler to validate start_date and end_date against pay period range and start <= end
  const handleDateFilterChange = useCallback(
    (key, value, payload) => {
      const payPeriodOpts = options?.pay_period || []
      const currentSelected = activeFilters?.pay_period_id
      const selectedPeriod = payPeriodOpts.find((p) => String(p.value) === String(currentSelected))

      if (key === 'start_date' && value) {
        if (selectedPeriod?.start_date && value < selectedPeriod.start_date) {
          showToast(`Start date cannot be earlier than pay period start (${selectedPeriod.start_date}).`, 'warning')
          return
        }
        if (selectedPeriod?.end_date && value > selectedPeriod.end_date) {
          showToast(`Start date cannot be later than pay period end (${selectedPeriod.end_date}).`, 'warning')
          return
        }
        if (activeFilters?.end_date && value > activeFilters.end_date) {
          showToast('Start date cannot be after end date.', 'warning')
          return
        }
      }

      if (key === 'end_date' && value) {
        if (selectedPeriod?.start_date && value < selectedPeriod.start_date) {
          showToast(`End date cannot be earlier than pay period start (${selectedPeriod.start_date}).`, 'warning')
          return
        }
        if (selectedPeriod?.end_date && value > selectedPeriod.end_date) {
          showToast(`End date cannot be later than pay period end (${selectedPeriod.end_date}).`, 'warning')
          return
        }
        if (activeFilters?.start_date && value < activeFilters.start_date) {
          showToast('End date cannot be before start date.', 'warning')
          return
        }
      }

      handleFilterChange(key, value, payload)
    },
    [options?.pay_period, activeFilters?.pay_period_id, activeFilters?.start_date, activeFilters?.end_date, handleFilterChange],
  )

  // Custom filter reset: reset optional filters while preserving mandatory pay period
  const handleResetFilters = useCallback(() => {
    if (setSearchText) setSearchText('')
    const currentPayPeriod = activeFilters?.pay_period_id
    patchUrl(
      currentPayPeriod ? { pay_period_id: String(currentPayPeriod), page: '1' } : { page: '1' },
      ['location_id', 'mess_fooding_header_id', 'start_date', 'end_date', 'search'],
    )
  }, [activeFilters?.pay_period_id, patchUrl, setSearchText])

  // Non-clearable pay period should not show as a dismissible badge
  const visibleAppliedFilters = useMemo(
    () => appliedFilters.filter((f) => f.key !== 'pay_period_id'),
    [appliedFilters],
  )

  const customActiveFilterCount = useMemo(
    () => visibleAppliedFilters.length + (searchText ? 1 : 0),
    [visibleAppliedFilters, searchText],
  )

  // 4. Data Fetching via useFetchList with Header Status tracking
  const [headerStatus, setHeaderStatus] = useState('')

  const {
    dataList: records,
    pagination,
    loading: tableLoading,
    fetchList,
    apiError,
    setApiError,
  } = useFetchList(messFoodingDisbursementApi.get, {
    companyId: company,
    page: pageNo,
    pageSize,
    filters: activeFilters,
    passAsObject: true,
    requireCompany: true,
    mapData: (data) => {
      if (data) {
        setHeaderStatus(data.mess_fooding_header_status || '')
      }
      return Array.isArray(data) ? data : data?.results || []
    },
  })

  // 5. Standardized Record Actions Orchestrator
  const recordActions = useRecordActions({
    deleteApiFn: messFoodingDisbursementApi.delete,
    historyApiFn: messFoodingDisbursementApi.getHistory,
    modelHistoryApiFn: messFoodingDisbursementApi.getModelHistory,
    onSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    modelName: 'Mess Fooding Disbursement',
  })

  // 6. Create & Edit Modal State
  const createModal = useModal()
  const editModal = useModal()
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)

  const handleCreate = async (payload) => {
    setSubmitting(true)
    try {
      await messFoodingDisbursementApi.create(payload)
      showToast('Disbursement record created successfully.', 'success')
      createModal.hide()
      fetchList(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create disbursement record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenEdit = (record) => {
    setSelectedRecord(record)
    editModal.show()
  }

  const handleUpdate = async (payload) => {
    const recordId = selectedRecord?.pk || selectedRecord?.id
    if (!recordId) return
    setSubmittingEdit(true)
    try {
      await messFoodingDisbursementApi.update(recordId, payload)
      showToast('Disbursement record updated successfully.', 'success')
      editModal.hide()
      setSelectedRecord(null)
      fetchList(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update disbursement record.', 'danger')
    } finally {
      setSubmittingEdit(false)
    }
  }

  // 7. Table Configuration
  const { columns, actions } = useMessFoodingDisbursementTableConfig({
    can,
    onEdit: handleOpenEdit,
    onHistory: (row) => recordActions.openHistory(row),
    onDelete: (row) => recordActions.openDelete(row),
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || companyLoading}
        subName="Mess Fooding"
        title="Mess Fooding Disbursement"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle
          title="Mess Fooding Disbursement"
          titleExtra={headerStatus ? <StatusBadge value={headerStatus} /> : null}
        />

        <Row>
          <Col xl={12}>
            {/* High-density Filters Section */}
            <MessFoodingDisbursementFilters
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields.filter((f) => f.queryParamKey !== 'start_date' && f.queryParamKey !== 'end_date')}
              startDate={activeFilters?.start_date || ''}
              endDate={activeFilters?.end_date || ''}
              minDate={options?.pay_period?.find((p) => String(p.value) === String(activeFilters?.pay_period_id))?.start_date || ''}
              maxDate={options?.pay_period?.find((p) => String(p.value) === String(activeFilters?.pay_period_id))?.end_date || ''}
              onFilterChange={handleDateFilterChange}
              onResetFilters={handleResetFilters}
              activeFilterCount={customActiveFilterCount}
              appliedFilters={visibleAppliedFilters}
              canCreate={can.create}
              canAuditViewModel={true}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            {/* Smart Table Section */}
            <SmartTableSection
              title="Mess Fooding Disbursements"
              titleIcon="solar:card-send-broken"
              data={records}
              columns={columns}
              actions={actions}
              can={can}
              isNavigation={false}
              searchPlaceholder="search using company name, location name and pay period name"
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) =>
                patchUrl({
                  page_size: String(size),
                  page: '1',
                })
              }
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              requireCompany={true}
              emptyText="No disbursement records found."
              selectCompanyText="Select a company to load disbursement records."
            />
          </Col>
        </Row>

        {/* Global Action Modals (Delete Confirmation, Record History, Model History) */}
        <ModuleActionModals recordActions={recordActions} />

        {/* Create Modal */}
        <CreateMessFoodingDisbursementModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Edit Modal */}
        <EditMessFoodingDisbursementModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={selectedRecord}
          submitting={submittingEdit}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MessFoodingDisbursementPage

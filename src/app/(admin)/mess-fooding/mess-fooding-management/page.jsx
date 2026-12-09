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
import useRowSelection from '@/hooks/useRowSelection'
import SmartTableSection from '@/components/table/SmartTableSection'
import { makeSelectionColumn } from '@/components/table/SelectionColumn'
import AppButton from '@/components/ui/AppButton'
import ExportDropdown from '@/components/ui/ExportDropdown'
import { showToast } from '@/utils/toast'

// Feature Imports
import { messFoodingHeaderApi } from './utils/messFoodingHeaderApi'
import MessFoodingHeaderFilters from './components/MessFoodingHeaderFilters'
import { formatMoney, useMessFoodingHeaderTableConfig } from './hooks/useMessFoodingHeaderTableConfig'
import CreateMessFoodingHeaderModal from './modals/CreateMessFoodingHeaderModal'
import BulkHeaderActionModal from './modals/BulkHeaderActionModal'
import MessFoodingSummaryExportModal from './modals/MessFoodingSummaryExportModal'

const FEATURE_NAME = 'mess-fooding-management'

const MessFoodingManagementPage = () => {
  const router = useRouter()

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'submit',
    'finalize',
    'export',
  ])
  const canBulk = Boolean(can.submit || can.finalize)

  // 2. Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await messFoodingHeaderApi.getUtils({ static: 'true' })
    return res?.companies || []
  })

  // 3. Static Utilities (Status options)
  const [statusOptions, setStatusOptions] = useState([
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SUBMITTED', label: 'Submitted' },
    { value: 'FINALIZED', label: 'Finalized' },
    { value: 'COLLECTED', label: 'Collected' },
  ])

  useEffect(() => {
    let active = true
    messFoodingHeaderApi
      .getUtils({ static: 'true' })
      .then((res) => {
        if (active && res?.status) {
          const opts = Object.entries(res.status).map(([val, lbl]) => ({
            value: val,
            label: lbl,
          }))
          if (opts.length) setStatusOptions(opts)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  // 4. Cascading Dropdown Config & Dependency Hook
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: company,
        queryParamKey: 'company_id',
      },
      mess_fooding: {
        dependsOn: 'company',
        apiKey: 'mess_fooding',
        queryParamKey: 'mess_fooding_id',
        responseKey: 'mess_fooding',
        searchParam: 'mess_fooding_search',
        pageParam: 'mess_fooding_page',
        label: 'Mess Fooding',
        valueKey: 'id',
        labelKey: (item) => item.location__name || item.location_name || item.name || `Setup #${item.id || item.pk}`,
      },
      pay_period: {
        dependsOn: 'company',
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        pageParam: 'payperiods_page',
        label: 'Pay Period',
        valueKey: 'id',
        labelKey: (item) => item.period_name,
      },
      status: {
        apiKey: 'static',
        queryParamKey: 'status',
        label: 'Status',
        options: statusOptions,
        isStatic: true,
      },
    }),
    [company, statusOptions],
  )

  const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    patchUrl,
  } = useDependencyDropdowns(messFoodingHeaderApi.getUtils, dropdownConfig, {
    defaultPageSize: 20,
  })

  // 5. Paginated List Fetching
  const {
    dataList: records,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(messFoodingHeaderApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: Boolean(company) && !companyLoading,
    errorMessage: 'Failed to fetch mess fooding header records.',
    // `totals` comes back only when a pay period is filtered: that period's grand totals,
    // summed over every page.
    mapPagination: (data) => ({
      currentPage: data?.current_page ?? 1,
      totalPage: data?.total_pages ?? 1,
      previousPage: data?.previous,
      nextPage: data?.next,
      totalRecords: data?.count ?? 0,
      totals: data?.totals ?? null,
    }),
  })

  // 6. Modal Controllers & State
  const createModal = useModal()
  const [submitting, setSubmitting] = useState(false)

  // 7. Record Actions (View Navigation, History Modals)
  const recordActions = useRecordActions({
    modelName: 'Mess Fooding Management',
    basePath: '/mess-fooding/mess-fooding-management',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: messFoodingHeaderApi.getHistory,
    modelHistoryApiFn: messFoodingHeaderApi.getModelHistory,
  })

  const handleCreate = async (payload) => {
    setSubmitting(true)
    try {
      const res = await messFoodingHeaderApi.create(payload)
      showToast('Mess fooding header created successfully.', 'success')
      createModal.hide()
      if (res?.pk || res?.id) {
        router.push(`/mess-fooding/mess-fooding-management/${res.pk || res.id}`)
      } else {
        fetchList(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create mess fooding header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // 8. Table Configuration
  const { columns, actions } = useMessFoodingHeaderTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: (row) => recordActions.openHistory(row),
  })

  // 9. Multi-select → Bulk Submit / Bulk Finalize
  //
  // Selection is offered once a pay period is filtered, so "select all" means every header of
  // that period. A row is selectable when the user can move it on: a draft they may submit or
  // a submitted header they may finalize. Each button acts only on the selected rows it applies to.
  const payPeriodId = activeFilters?.pay_period_id
  const tableRows = useMemo(() => (records || []).map((row) => ({ ...row, id: row.pk })), [records])
  const isBulkEligible = useCallback(
    (row) => Boolean((can.submit && row.can_submit) || (can.finalize && row.can_finalize)),
    [can.submit, can.finalize],
  )
  const selection = useRowSelection(tableRows, isBulkEligible)
  const submitRows = useMemo(() => selection.validRows.filter((row) => row.can_submit), [selection.validRows])
  const finalizeRows = useMemo(() => selection.validRows.filter((row) => row.can_finalize), [selection.validRows])

  const bulkActionModal = useModal()
  const [bulkAction, setBulkAction] = useState('submit')
  const openBulkAction = (action) => {
    setBulkAction(action)
    bulkActionModal.show()
  }

  // Leaving the pay period behind leaves selection mode too: its ticks belonged to that period.
  const { active: selectionActive, toggle: toggleSelection } = selection
  useEffect(() => {
    if (!payPeriodId && selectionActive) toggleSelection()
  }, [payPeriodId, selectionActive, toggleSelection])

  const tableColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle: 'Only draft headers can be submitted and submitted headers finalized.',
        }),
        ...columns,
      ]),
    [columns, selection],
  )

  // 10. Pay-period summary export — offered once a pay period is filtered.
  const summaryExportModal = useModal()
  const payPeriodLabel = useMemo(() => {
    if (!payPeriodId) return ''
    const fromRows = (records || []).find((row) => row.pay_period_name)?.pay_period_name
    if (fromRows) return fromRows
    const field = (fields || []).find((f) => f.queryParamKey === 'pay_period_id')
    const option = (field?.options || []).find((o) => String(o.value) === String(payPeriodId))
    return option?.label || ''
  }, [payPeriodId, records, fields])

  const moreThanOnePage = Number(pagination?.totalRecords || 0) > tableRows.length

  // Footer: the label spans the serial column and every column before the money ones, then one
  // cell per money column, then an empty cell under Actions.
  const totals = pagination?.totals
  const footerCells = useMemo(() => {
    if (!totals) return null
    const moneyStart = tableColumns.findIndex((col) => col.key === 'total_disbursed')
    return [
      { content: <span className="fw-bold">Total</span>, colSpan: moneyStart + 1, align: 'end' },
      ...['total_disbursed', 'total_collectable', 'total_collected'].map((key) => ({
        content: <span className="fw-bold">{formatMoney(totals[key])}</span>,
        align: 'end',
      })),
      { content: <span className="fw-bold text-primary">{formatMoney(totals.net_balance)}</span>, align: 'end' },
      { content: null },
    ]
  }, [totals, tableColumns])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || companyLoading}
        subName="Mess Fooding"
        title="Mess Fooding Management"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Mess Fooding Management" />

        <Row>
          <Col xl={12}>
            {/* High-density Filters Section */}
            <MessFoodingHeaderFilters
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              canCreate={can.create}
              canAuditViewModel={Boolean(can?.auditViewModel)}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            {/* Smart Table Section */}
            <SmartTableSection
              title="Mess Fooding Management"
              titleIcon="solar:tuning-square-2-broken"
              data={tableRows}
              columns={tableColumns}
              footerCells={footerCells}
              actions={actions}
              can={can}
              searchActions={
                company && (canBulk || (can.export && payPeriodId)) ? (
                  <div className="d-flex align-items-center gap-2">
                    {can.export && payPeriodId && (
                      <ExportDropdown
                        can={{ export: true, excel_export: false }}
                        label="Export"
                        onExport={() => summaryExportModal.show()}
                      />
                    )}
                    {canBulk && (
                      <AppButton
                        variant={selection.active ? 'danger' : 'outline-primary'}
                        icon={selection.active ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'}
                        onClick={selection.toggle}
                        disabled={!selection.active && !payPeriodId}
                        title={!payPeriodId ? 'Filter by a pay period to select its headers' : undefined}
                      >
                        {selection.active ? 'Cancel Selection' : 'Multi-Select'}
                      </AppButton>
                    )}
                  </div>
                ) : null
              }
              bulkActionsSection={
                selection.active ? (
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <span className="fs-13 text-muted">
                      {selection.validIds.length} header{selection.validIds.length === 1 ? '' : 's'} selected
                      {moreThanOnePage && ' (this page only — increase the page size to select more)'}
                    </span>
                    {can.submit && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:upload-square-broken"
                        onClick={() => openBulkAction('submit')}
                        disabled={!submitRows.length}
                      >
                        Bulk Submit ({submitRows.length})
                      </AppButton>
                    )}
                    {can.finalize && (
                      <AppButton
                        variant="success"
                        size="sm"
                        icon="solar:check-circle-broken"
                        onClick={() => openBulkAction('finalize')}
                        disabled={!finalizeRows.length}
                      >
                        Bulk Finalize ({finalizeRows.length})
                      </AppButton>
                    )}
                  </div>
                ) : null
              }
              isNavigation={true}
              searchPlaceholder="Company name, Location name, Period name"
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
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText={!company ? 'Select a company to load records.' : 'No mess fooding header records found.'}
              emptyAction={
                can.create && company
                  ? {
                      label: 'Create Header',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: createModal.show,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        {/* Create Modal */}
        <CreateMessFoodingHeaderModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Bulk Submit / Finalize — confirm, then per-header results */}
        <BulkHeaderActionModal
          show={bulkActionModal.open}
          onHide={bulkActionModal.hide}
          action={bulkAction}
          rows={bulkAction === 'finalize' ? finalizeRows : submitRows}
          companyId={company}
          onDone={() => {
            selection.clear()
            fetchList(company, pageNo, pageSize, activeFilters)
          }}
        />

        {/* Pay-period summary PDF */}
        <MessFoodingSummaryExportModal
          show={summaryExportModal.open}
          onHide={summaryExportModal.hide}
          company={company}
          payPeriodId={payPeriodId}
          payPeriodLabel={payPeriodLabel}
        />

        {/* Module Action Modals (History Modals) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MessFoodingManagementPage

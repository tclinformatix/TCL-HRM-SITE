'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useOpt from '@/hooks/useOpt'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { showToast } from '@/utils/toast'

import ReceiptFilters from './components/ReceiptFilters'
import ReceiptModal from './modals/ReceiptModal'
import { useReceiptTableConfig } from './hooks/useReceiptTableConfig'
import { receiptApi } from './utils/receiptApi'

const FEATURE_NAME = 'receipt-management'

const ReceiptManagementPage = () => {
  const router = useRouter()

  // 1. Permissions (real per-action grants)
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'allocate', 'submit', 'approve', 'reject', 'post', 'cancel', 'reverse',
    'audit-view', 'audit-view-model',
  ])

  // 2. Company scope (module-owned companies lookup)
  const [company, setCompany] = useState('')
  const fetchCompanies = useCallback(async () => {
    const res = await receiptApi.lookups.companies()
    const list = (res?.companies || res?.results || []).map((c) => ({
      id: c.id,
      company_name: c.company_name || c.label,
    }))
    return { companies: list }
  }, [])

  const { initLoading, companies = [] } = useModuleUtils(
    fetchCompanies,
    { companies: [] },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load companies',
    },
  )
  const companyOptions = useOpt(companies, 'id', 'company_name')

  // 3. Filters / URL state
  const {
    pageNo, pageSize, searchText, setSearchText, patchUrl,
    activeFilters, activeFilterCount, handleFilterChange, handleClearFilters, handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status', 'receipt_type', 'date_from', 'date_to'],
    defaultPageSize: 20,
  })

  const appliedFilters = useMemo(() => {
    const out = []
    if (activeFilters.status) out.push({ key: 'status', label: 'Status', value: activeFilters.status })
    if (activeFilters.receipt_type) out.push({ key: 'receipt_type', label: 'Type', value: activeFilters.receipt_type })
    if (activeFilters.date_from) out.push({ key: 'date_from', label: 'From', value: activeFilters.date_from })
    if (activeFilters.date_to) out.push({ key: 'date_to', label: 'To', value: activeFilters.date_to })
    return out
  }, [activeFilters])

  // 4. Paginated register
  const fetchListFn = useCallback((companyId, size, pageNum, filters) =>
    receiptApi.receipts.fetch({
      company: companyId,
      status: filters?.status || undefined,
      receiptType: filters?.receipt_type || undefined,
      dateFrom: filters?.date_from || undefined,
      dateTo: filters?.date_to || undefined,
      page: pageNum,
      pageSize: size,
    }), [])

  const {
    dataList: receipts, pagination, loading: tableLoading, apiError, setApiError, fetchList,
  } = useFetchList(fetchListFn, { errorMessage: 'Failed to fetch receipts.' })

  useEffect(() => {
    if (company && !initLoading) fetchList(company, pageNo, pageSize, activeFilters)
  }, [company, pageNo, pageSize, activeFilters, fetchList, initLoading])

  const refresh = useCallback(() => fetchList(company, pageNo, pageSize, activeFilters),
    [fetchList, company, pageNo, pageSize, activeFilters])

  // 5. Modals + audit history + client-side search
  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Receipt',
    basePath: '/accounting/receipt-management',
    selectedCompany: company,
    historyApiFn: receiptApi.receipts.getHistory,
    modelHistoryApiFn: receiptApi.receipts.getHistory,
    recordLabel: (row) => row?.receipt_no || 'Receipt',
  })

  const { columns, actions } = useReceiptTableConfig({ onHistory: recordActions.recordHistoryModal.show })

  const tableCan = useMemo(() => ({
    view: can.view,
    auditView: can.auditView,
    auditViewModel: can.auditViewModel,
  }), [can])

  const filteredReceipts = useMemo(() => {
    const q = (searchText || '').trim().toLowerCase()
    if (!q) return receipts
    return receipts.filter((p) =>
      [p.receipt_no, p.payer_display, p.payer_name, p.bank_account_number].some((v) => v?.toLowerCase?.().includes(q)))
  }, [receipts, searchText])

  const handleRowClick = useCallback((row) => {
    router.push(`/accounting/receipt-management/${row.id}?company=${company}`)
  }, [router, company])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Accounting"
        title="Receipts"
      >
        <PageTitle title="Receipts" />

        <Row>
          <Col xl={12}>
            <ReceiptFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              activeFilters={appliedFilters}
              activeFilterCount={activeFilterCount}
              canCreate={can.create}
              onCreate={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenModelHistory={recordActions.modelHistoryModal.show}
            />

            <div className="mb-3 border rounded p-2 bg-light d-flex align-items-center">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
              <small className="text-muted">
                Click a row to open the receipt, run its maker-checker approval lifecycle (submit → approve → post) and manage receivable allocations.
              </small>
            </div>

            <SmartTableSection
              title="Receipt Register"
              titleIcon="solar:wallet-money-broken"
              company={company}
              data={filteredReceipts}
              columns={columns}
              actions={actions}
              can={tableCan}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by receipt no, payer…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({
                page_size: String(size),
                page: '1',
              })}
              onRowClick={handleRowClick}
              emptyText="No receipts found."
              selectCompanyText="Select a company to view receipts."
            />
          </Col>
        </Row>

        <ReceiptModal
          show={createModal.open}
          companyId={company}
          onHide={createModal.hide}
          onSaved={(receipt) => {
            createModal.hide()
            showToast('Receipt created.', 'success')
            if (receipt?.id) router.push(`/accounting/receipt-management/${receipt.id}?company=${company}`)
            else refresh()
          }}
          showAlert={showToast}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ReceiptManagementPage

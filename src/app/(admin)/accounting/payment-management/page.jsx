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

import PaymentFilters from './components/PaymentFilters'
import PaymentModal from './modals/PaymentModal'
import { usePaymentTableConfig } from './hooks/usePaymentTableConfig'
import { paymentApi } from './utils/paymentApi'

const FEATURE_NAME = 'payment-management'

const PaymentManagementPage = () => {
  const router = useRouter()

  // 1. Permissions (real per-action grants — replaces the old canUpdate:false stub)
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'submit', 'approve', 'reject', 'release', 'post', 'cancel', 'reverse',
    'audit-view', 'audit-view-model',
  ])

  // 2. Company scope (module-owned companies lookup)
  const [company, setCompany] = useState('')
  const fetchCompanies = useCallback(async () => {
    const res = await paymentApi.lookups.companies()
    const list = (res?.results || []).map((c) => ({
 id: c.id,
company_name: c.label 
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
errorMessage: 'Failed to load companies' 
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
    filterKeys: ['status', 'payment_type', 'date_from', 'date_to'],
    defaultPageSize: 20,
  })

  const appliedFilters = useMemo(() => {
    const out = []
    if (activeFilters.status) out.push({
 key: 'status',
label: 'Status',
value: activeFilters.status 
})
    if (activeFilters.payment_type) out.push({
 key: 'payment_type',
label: 'Type',
value: activeFilters.payment_type 
})
    if (activeFilters.date_from) out.push({
 key: 'date_from',
label: 'From',
value: activeFilters.date_from 
})
    if (activeFilters.date_to) out.push({
 key: 'date_to',
label: 'To',
value: activeFilters.date_to 
})
    return out
  }, [activeFilters])

  // 4. Paginated register
  const fetchListFn = useCallback((companyId, size, pageNum, filters) =>
    paymentApi.payments.fetch({
      company: companyId,
      status: filters?.status || undefined,
      paymentType: filters?.payment_type || undefined,
      dateFrom: filters?.date_from || undefined,
      dateTo: filters?.date_to || undefined,
      page: pageNum,
      pageSize: size,
    }), [])

  const {
    dataList: payments, pagination, loading: tableLoading, apiError, setApiError, fetchList,
  } = useFetchList(fetchListFn, { errorMessage: 'Failed to fetch payments.' })

  useEffect(() => {
    if (company && !initLoading) fetchList(company, pageNo, pageSize, activeFilters)
  }, [company, pageNo, pageSize, activeFilters, fetchList, initLoading])

  const refresh = useCallback(() => fetchList(company, pageNo, pageSize, activeFilters),
    [fetchList, company, pageNo, pageSize, activeFilters])

  // 5. Modals + audit history + client-side search
  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Payment',
    basePath: '/accounting/payment-management',
    selectedCompany: company,
    historyApiFn: paymentApi.payments.getHistory,
    modelHistoryApiFn: paymentApi.payments.getHistory,
    recordLabel: (row) => row?.payment_no || 'Payment',
  })

  const { columns, actions } = usePaymentTableConfig({ onHistory: recordActions.recordHistoryModal.show })

  const tableCan = useMemo(() => ({
    view: can.view,
    auditView: can.auditView,
    auditViewModel: can.auditViewModel,
  }), [can])

  const filteredPayments = useMemo(() => {
    const q = (searchText || '').trim().toLowerCase()
    if (!q) return payments
    return payments.filter((p) =>
      [p.payment_no, p.payee_name, p.supplier_name].some((v) => v?.toLowerCase?.().includes(q)))
  }, [payments, searchText])

  const handleRowClick = useCallback((row) => {
    router.push(`/accounting/payment-management/${row.id}?company=${company}`)
  }, [router, company])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Accounting"
        title="Payments (AP)"
      >
        <PageTitle title="Payments (AP)" />

        <Row>
          <Col xl={12}>
            <PaymentFilters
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
                Click a row to open the payment, run its lifecycle (submit → release → post) and view the
                signatory approval chain. Sensitive actions are confirmed before they run.
              </small>
            </div>

            <SmartTableSection
              title="Payment Register"
              titleIcon="solar:wallet-money-broken"
              company={company}
              data={filteredPayments}
              columns={columns}
              actions={actions}
              can={tableCan}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by payment no, payee…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
              onRowClick={handleRowClick}
              emptyText="No payments found."
              selectCompanyText="Select a company to view payments."
            />
          </Col>
        </Row>

        <PaymentModal
          show={createModal.open}
          companyId={company}
          onHide={createModal.hide}
          onSaved={(payment) => {
            createModal.hide()
            showToast('Payment created.', 'success')
            if (payment?.id) router.push(`/accounting/payment-management/${payment.id}?company=${company}`)
            else refresh()
          }}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default PaymentManagementPage

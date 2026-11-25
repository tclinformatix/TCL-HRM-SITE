'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import EmergencyOpenRecordsBanner from '@/components/payroll/EmergencyOpenRecordsBanner'
import PageTitle from '@/components/ui/PageTitle'
import KpiTile from '@/components/ui/KpiTile'
import SmartTableSection from '@/components/table/SmartTableSection'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DisbursementProgress from '@/components/payroll/DisbursementProgress'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import { useModal } from '@/hooks/useModalView'
import usePayrollDisbursementPermissions, {
  DISBURSEMENT_FEATURES,
} from '@/hooks/usePayrollDisbursementPermissions'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'
import DisbursementFilters from './components/DisbursementFilters'
import HoldRegisterModal from './modals/HoldRegisterModal'
import { payrollDisbursementApi } from './utils/payrollDisbursementApi'

/**
 * Payroll Disbursement — the queue.
 *
 * Only runs that still have somebody to pay: approved, and not yet paid in full. Paying used
 * to happen from the run page and the records sheet, both of which show every run and every
 * record whatever their state; here the list *is* the work left to do, and a run drops off
 * it the moment its last salary is paid.
 *
 * The KPI strip answers the questions asked before opening any run — how much is waiting,
 * how much of that is stopped by a hold, how many salaries are half-paid, and how much has
 * been paid but not yet posted by finance.
 */
const FILTER_FIELDS = {
  location: {
    dependsOn: 'company',
    apiKey: 'location',
    queryParamKey: 'location_id',
    responseKey: 'locations',
    pageParam: 'locations_page',
    searchParam: 'location_search',
    label: 'Location',
    valueKey: 'id',
    labelKey: 'name',
  },
  pay_period: {
    dependsOn: 'company',
    apiKey: 'pay_period',
    queryParamKey: 'pay_period_id',
    responseKey: 'payperiods',
    pageParam: 'payperiods_page',
    searchParam: 'pay_period_search',
    label: 'Pay Period',
    valueKey: 'id',
    labelKey: 'period_name',
  },
}

const PayrollDisbursementPage = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = usePayrollDisbursementPermissions()

  const {
    companies, companyId: company, loading: initLoading, handleCompanyChange,
  } = useCompanyFilter(() => payrollDisbursementApi.getUtils({ static: 'true' })
    .then((r) => r.companies || []))

  const {
    appliedFilters, fields, handleFilterChange, handleClearFilters,
    searchText, setSearchText, pageNo, pageSize, activeFilters, activeFilterCount, patchUrl,
  } = useDependencyDropdowns(
    payrollDisbursementApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location: FILTER_FIELDS.location,
      pay_period: FILTER_FIELDS.pay_period,
    },
    { defaultPageSize: 10 },
  )

  const {
    dataList: runs, pagination, loading: tableLoading, apiError, setApiError, fetchList,
  } = useFetchList(payrollDisbursementApi.runs, {
    companyId: company,
    page: pageNo,
    pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: !initLoading,
  })

  const [summary, setSummary] = useState(null)
  const loadSummary = useCallback(async () => {
    if (!company) { setSummary(null); return }
    try {
      setSummary(await payrollDisbursementApi.summary({ company_id: company, ...activeFilters }))
    } catch {
      // The queue still renders; the strip just stays empty.
      setSummary(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, JSON.stringify(activeFilters)])
  useEffect(() => { loadSummary() }, [loadSummary])

  const holdsModal = useModal()

  const openRun = useCallback((row) => {
    router.push(`/payroll/payroll-disbursement/${row.id}?company_id=${company}`)
  }, [router, company])

  const columns = useMemo(() => [
    {
      key: 'run_name',
      label: 'Payroll Run',
      underlineOnHover: true,
      render: (value, row) => (
        <div style={{ maxWidth: 300, whiteSpace: 'normal' }}>
          <div className="fw-semibold text-dark">{value}</div>
          <small className="text-muted">
            {row.pay_period_name}
            {row.approved_at && ` · approved ${formatDate(row.approved_at)}`}
          </small>
        </div>
      ),
    },
    {
      key: 'locations',
      label: 'Locations',
      render: (value) => {
        const names = (value || []).map((l) => l.name)
        return (
          <span className="text-muted fs-13 d-inline-block text-truncate" style={{ maxWidth: 260 }}
            title={names.join(', ')}>
            {names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ') || '—'}
          </span>
        )
      },
    },
    {
      key: 'record_count',
      label: 'People',
      align: 'center',
      render: (value, row) => (
        <div className="text-center">
          <div className="fw-semibold">{value}</div>
          <small className="text-muted">{row.paid_count} paid</small>
        </div>
      ),
    },
    {
      key: 'paid_total',
      label: 'Progress',
      render: (value, row) => (
        <DisbursementProgress
          compact
          netTotal={row.net_total}
          paidTotal={value}
          heldAmount={row.held_amount}
          partialCount={row.partial_count}
          heldCount={row.held_count}
        />
      ),
    },
    {
      key: 'outstanding_total',
      label: 'Still to Pay',
      align: 'end',
      render: (value, row) => (
        <div className="text-end">
          <div className="fw-bold font-monospace text-primary">{formatCurrency(value)}</div>
          <small className="text-muted font-monospace">of {formatCurrency(row.net_total)}</small>
        </div>
      ),
    },
  ], [])

  const actions = useMemo(() => [
    { key: 'view', label: 'Open', icon: 'solar:card-send-broken', onClick: openRun },
  ], [openRun])

  const refresh = useCallback(() => {
    fetchList(company, pageNo, pageSize, activeFilters)
    loadSummary()
  }, [fetchList, company, pageNo, pageSize, activeFilters, loadSummary])

  return (
    <PageAccessGuard featureName={DISBURSEMENT_FEATURES} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Payroll"
        title="Payroll Disbursement"
      >
        <PageTitle title="Payroll Disbursement" subName="Payroll" />
        <EmergencyOpenRecordsBanner companyId={company} focus="payroll" />

        <Row className="g-3 mb-3">
          <Col xs={6} md={4} xl>
            <KpiTile
              label="Ready to Pay"
              value={formatCurrency(summary?.ready_total || 0)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${summary?.ready_count ?? 0} salaries across ${summary?.run_count ?? 0} run(s)`}
            />
          </Col>
          <Col xs={6} md={4} xl>
            <KpiTile
              label="Part-paid"
              value={summary?.partial_count ?? 0}
              icon="solar:wallet-money-broken"
              variant="warning"
              sub="Salaries paid in part, rest still owed"
            />
          </Col>
          <Col xs={6} md={4} xl>
            <KpiTile
              label="On Hold"
              value={formatCurrency(summary?.held_amount || 0)}
              icon="solar:hand-stars-broken"
              variant="danger"
              sub={`${summary?.held_count ?? 0} salary hold(s)`}
              onClick={company ? holdsModal.show : undefined}
              title="Open the hold register"
            />
          </Col>
          <Col xs={6} md={6} xl>
            <KpiTile
              label="Paid So Far"
              value={formatCurrency(summary?.paid_total || 0)}
              icon="solar:check-circle-broken"
              variant="success"
              sub={`of ${formatCurrency(summary?.net_total || 0)} net payroll`}
            />
          </Col>
          <Col xs={12} md={6} xl>
            <KpiTile
              label="Awaiting Posting"
              value={summary?.awaiting_posting_count ?? 0}
              icon="solar:document-text-broken"
              variant="info"
              sub={`${formatCurrency(summary?.awaiting_posting_amount || 0)} in vouchers finance has not posted`}
            />
          </Col>
        </Row>

        <DisbursementFilters
          companyOptions={companies}
          company={company}
          onCompanyChange={handleCompanyChange}
          fields={fields}
          onFilterChange={handleFilterChange}
          onResetFilters={handleClearFilters}
          activeFilterCount={activeFilterCount}
          appliedFilters={appliedFilters}
          onOpenHolds={holdsModal.show}
          heldCount={summary?.held_count || 0}
        />

        <SmartTableSection
          data={runs}
          columns={columns}
          actions={actions}
          can={{ ...can, view: true }}
          pagination={pagination}
          tableLoading={tableLoading}
          searchText={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search by run or pay period"
          pageSize={pageSize}
          onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          company={company}
          onRowClick={openRun}
          title="Awaiting Disbursement"
          titleIcon="solar:card-send-broken"
          emptyText="Nothing to pay — every approved run is paid in full."
          className="mt-3"
        />
        <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
          A run appears here once it is approved, and leaves once every salary in it is paid
          in full. A held salary keeps its run here until the hold is released and it is paid.
        </div>

        <HoldRegisterModal
          show={holdsModal.open}
          onHide={holdsModal.hide}
          companyId={company}
          canRelease={can.releaseHold}
          onChanged={refresh}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default PayrollDisbursementPage

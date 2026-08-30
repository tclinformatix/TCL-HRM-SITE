'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Form } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterContainer from '@/components/ui/FilterContainer'
import StatusBadge from '@/components/ui/StatusBadge'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import formatDate from '@/utils/formatDate'
import { formatCurrency } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import bankAdviceApi, {
  ADVICE_STATUSES, bankAdviceTemplateApi, statusTone,
} from '@/utils/bankAdviceApi'

/**
 * Every salary advice a company has raised.
 *
 * Advices are *generated from a payroll run*, never created here — the schedule
 * has to come from what payroll calculated or the letter stops being evidence of
 * it. So this page lists, filters and prints; the Generate button lives on the
 * payroll run, which is the only place that knows who is being paid.
 */
const FEATURE = 'bank-advice'

const BankAdviceListPage = () => {
  const router = useRouter()
  const { can, loading: permissionsLoading } = useModulePermissions(FEATURE)

  const [advices, setAdvices] = useState([])
  const [tableLoading, setTableLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [status, setStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const load = useCallback(async (companyId, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await bankAdviceApi.list({ company_id: companyId, ...filters })
      setAdvices(Array.isArray(data) ? data : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) setApiError(err)
      else showToast(err.message || 'Failed to load bank advices.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const {
    companies,
    companyId,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(bankAdviceTemplateApi.getCompanies, {
    onCompanySelected: (id) => load(id),
  })

  // Filters are applied server-side, so a change re-fetches. Debounced, because
  // the search box fires per keystroke and a company's register is one query.
  useEffect(() => {
    if (!companyId) return undefined
    const timer = setTimeout(() => {
      load(companyId, {
        search: searchText, status, from_date: fromDate, to_date: toDate,
      })
    }, 350)
    return () => clearTimeout(timer)
  }, [companyId, searchText, status, fromDate, toDate, load])

  const companyOptions = useOpt(companies, 'id', 'name')

  const openAdvice = useCallback((row) => {
    router.push(`/payroll/bank-advice/${row.id}?company=${companyId}`)
  }, [router, companyId])

  const openPdf = useCallback((row) => {
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(row.id) })
    } catch (err) {
      showToast(err.message || 'Could not open the letter.', 'danger')
    }
  }, [])

  const columns = useMemo(() => [
    {
      key: 'reference_no',
      label: 'Reference',
      underlineOnHover: true,
      render: (value, row) => (
        <div>
          <div className="fw-medium text-dark font-monospace">{value || '—'}</div>
          <small className="text-muted">{formatDate(row.advice_date, '—')}</small>
        </div>
      ),
    },
    {
      key: 'bank_name',
      label: 'Bank',
      render: (value, row) => (
        <div>
          <div className="fw-medium text-dark">{value || '—'}</div>
          <small className="text-muted">{row.branch_name || '—'}</small>
        </div>
      ),
    },
    {
      key: 'location_names',
      label: 'Covers',
      render: (value, row) => (
        <div>
          <div className="fw-medium text-dark">
            {(value || []).join(', ') || 'Selected employees'}
          </div>
          <small className="text-muted">
            {row.employee_count} employee{row.employee_count === 1 ? '' : 's'}
          </small>
        </div>
      ),
    },
    {
      key: 'pay_period_name',
      label: 'Pay Period',
      render: (value, row) => (
        <div>
          <div className="fw-medium text-dark">{value || '—'}</div>
          <small className="text-muted">{row.run_name || '—'}</small>
        </div>
      ),
    },
    {
      key: 'total_amount',
      label: 'Amount',
      align: 'end',
      render: (value) => (
        <span className="fw-bold text-primary font-monospace">{formatCurrency(value)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value, row) => (
        <StatusBadge
          value={value}
          status_display={row.status_display}
          variant={statusTone(value)}
        />
      ),
    },
  ], [])

  const actions = useMemo(() => [
    { key: 'view', onClick: openAdvice },
    { key: 'export', label: 'Open Letter', icon: 'solar:printer-broken', onClick: openPdf },
  ], [openAdvice, openPdf])

  return (
    <PageAccessGuard featureName={FEATURE} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Bank Advice"
        title="Bank Advice"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title="Bank Advice" />

        <FilterContainer>
          <div style={{ minWidth: '240px', maxWidth: '320px' }}>
            <CompanyFilter
              options={companyOptions}
              value={companyId}
              onChange={handleCompanyChange}
            />
          </div>
          <div style={{ minWidth: '160px' }}>
            <Form.Select
              value={status}
              style={{ height: 42 }}
              onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {ADVICE_STATUSES.map((entry) => (
                <option key={entry.value} value={entry.value}>{entry.label}</option>
              ))}
            </Form.Select>
          </div>
          <div style={{ minWidth: '150px' }}>
            <UniversalDatePicker
              type="date" style={{ height: 42 }} placeholder="From"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div style={{ minWidth: '150px' }}>
            <UniversalDatePicker
              type="date" style={{ height: 42 }} placeholder="To"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
          <AppButton
            variant="light"
            icon="solar:document-add-broken"
            onClick={() => router.push('/payroll/bank-advice-templates')}>
            Templates
          </AppButton>
        </FilterContainer>

        {!companyId ? (
          <Card>
            <CardBody className="text-center py-5 text-muted">
              Select a company to see the salary advices it has issued.
            </CardBody>
          </Card>
        ) : (
          <>
            <SmartTableSection
              data={advices}
              columns={columns}
              actions={actions}
              can={can}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              searchPlaceholder="Search by reference number"
              company={companyId}
              onRowClick={openAdvice}
              title="Bank Advices"
              titleIcon="solar:letter-broken"
              recordCount={advices.length}
              emptyText="No advices match these filters."
              className="mt-3"
            />
            <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
              An advice is raised from an approved payroll run — open the run and use
              Generate Bank Advice, so the schedule matches what payroll calculated.
            </div>
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BankAdviceListPage

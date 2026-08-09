'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useCallback, useEffect, useMemo } from 'react'
import { Row, Col, Form, Alert } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { formatAmount } from '@/utils/numberFormatter'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useManualReconciliationTableConfig } from '../hooks/useManualReconciliationTableConfig'
import { showToast } from '@/utils/toast'

const today = () => new Date().toISOString().slice(0, 10)
const monthAgo = () => {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return d.toISOString().slice(0, 10)
}

const StatCard = ({ label, value, variant }) => (
  <Col>
    <div className={`text-center rounded py-2 px-2 bg-${variant} text-white h-100 d-flex flex-column justify-content-center`}>
      <div className="small text-uppercase opacity-75">{label}</div>
      <div className="fw-bold fs-5">{value}</div>
    </div>
  </Col>
)

/**
 * File-less "tick & bash" bank reconciliation — load the cash-book (GL) vouchers
 * hitting a bank account in a date window and mark which ones have passed the bank,
 * stamping a bank-pass date.
 */
const ManualReconcileSection = ({ companyId, bankAccount, uiPermissions }) => {
  const can = uiPermissions.reconcileEntry

  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [passDates, setPassDates] = useState({})
  const [summary, setSummary] = useState({})
  const [bookOpeningBalance, setBookOpeningBalance] = useState(0)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    patchUrl,
    activeFilters,
    handleFilterChange,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['from_date', 'to_date', 'pending_only'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  const fromDate = activeFilters.from_date || monthAgo()
  const toDate = activeFilters.to_date || today()
  const pendingOnly = activeFilters.pending_only !== '0'

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const res = await reconciliationApi.manual.loadVouchers({
      companyId: companyUUID,
      bankAccount,
      fromDate: filters.from_date || monthAgo(),
      toDate: filters.to_date || today(),
      pendingOnly: filters.pending_only !== '0',
      page: pageNum,
      pageSize: size,
    })
    return res
  }, [bankAccount])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchVouchers,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to load vouchers.',
    mapData: (res) => {
      setSummary(res?.summary || {})
      setBookOpeningBalance(res?.book_opening_balance || 0)

      const pd = {}
      res?.results?.forEach?.((r) => {
        pd[r.journal_line] = r.bank_pass_date || r.voucher_date || today()
      })
      setPassDates(pd)
      setSelected(new Set())

      return res?.results || []
    }
  })

  useEffect(() => {
    if (companyId && bankAccount) {
      fetchVouchers(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, bankAccount, pageNo, pageSize, activeFilters, fetchVouchers])

  const load = useCallback(() => {
    if (companyId && bankAccount) {
      fetchVouchers(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, bankAccount, pageNo, pageSize, activeFilters, fetchVouchers])

  const selectable = rows.filter((r) => r.status !== 'RECONCILED')
  const allSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.journal_line))

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.journal_line)))
  const setPass = (id, v) => setPassDates((prev) => ({ ...prev, [id]: v }))

  const reconcileSelected = async () => {
    const items = [...selected].map((id) => ({ journal_line: id, bank_pass_date: passDates[id] }))
    if (!items.length) {
      showToast('Select at least one voucher.', 'warning')
      return
    }
    if (items.some((i) => !i.bank_pass_date)) {
      showToast('Enter a bank pass date for every selected voucher.', 'warning')
      return
    }
    try {
      setBusy(true)
      const res = await reconciliationApi.manual.reconcile(bankAccount, items)
      showToast(`${res.reconciled} voucher(s) reconciled.`, 'success')
      load()
    } catch (e) {
      showToast(`Reconcile failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const unreconcile = async (id) => {
    try {
      setBusy(true)
      await reconciliationApi.manual.unreconcile(bankAccount, [id])
      showToast('Voucher un-reconciled.', 'success')
      load()
    } catch (e) {
      showToast(`Un-reconcile failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const appliedFilters = useMemo(() => {
    return pendingOnly ? [{ key: 'pending_only', label: 'Pending only', value: 'Yes' }] : []
  }, [pendingOnly])

  const handleRemoveFilter = () => handleFilterChange('pending_only', '0')

  const { columns } = useManualReconciliationTableConfig({
    selected,
    toggle,
    allSelected,
    toggleAll,
    selectable,
    passDates,
    setPass,
    unreconcile,
    busy,
    canUpdate: can.update,
  })

  if (!companyId) {
    return (
      <div className="p-3">
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to load vouchers.</span>
        </div>
      </div>
    )
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Manual Reconciliation"
    >
      <div className="p-3">
        <FilterContainer
          activeFilterCount={pendingOnly ? 1 : 0}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
        >
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <Form.Label className="small text-muted mb-1">From Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={fromDate}
                onChange={(e) => handleFilterChange('from_date', e.target.value)}
                style={{ height: '38px' }}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small text-muted mb-1">To Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={toDate}
                onChange={(e) => handleFilterChange('to_date', e.target.value)}
                style={{ height: '38px' }}
              />
            </Col>
            <Col md={4} className="pb-2">
              <Form.Check
                type="checkbox"
                id="pending-only"
                label="Pending only"
                checked={pendingOnly}
                onChange={(e) => handleFilterChange('pending_only', e.target.checked ? '1' : '0')}
              />
            </Col>
          </Row>
        </FilterContainer>

        {!bankAccount && (
          <Alert variant="info" className="mb-3">
            Select a Bank Account, From Date, To Date to View Reconciliations.
          </Alert>
        )}

        {bankAccount && rows.length > 0 && (
          <Row className="g-2 mb-3">
            <StatCard label="Total" value={summary.total ?? 0} variant="info" />
            <StatCard label="Reconciled" value={summary.reconciled ?? 0} variant="success" />
            <StatCard label="Pending" value={summary.pending ?? 0} variant="warning" />
            <StatCard label="New" value={summary.new ?? 0} variant="secondary" />
            <Col xs={12} md={4}>
              <div className="text-center rounded py-2 px-2 bg-primary text-white h-100 d-flex flex-column justify-content-center">
                <div className="small text-uppercase opacity-75">Book Opening Balance</div>
                <div className="fw-bold fs-5">{formatAmount(bookOpeningBalance)}</div>
              </div>
            </Col>
          </Row>
        )}

        {bankAccount && rows.length > 0 && (
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="text-muted small">{selected.size} of {selectable.length} selected</span>
            {can.update && (
              <Button variant="success" size="sm" onClick={reconcileSelected} disabled={busy || selected.size === 0}>
                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />Reconcile Selected
              </Button>
            )}
          </div>
        )}

        <SmartTableSection
          title="GL Vouchers"
          titleIcon="solar:bill-list-broken"
          company={companyId}
          data={rows}
          columns={columns}
          actions={[]}
          pagination={pagination}
          tableLoading={loading}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          rowClassName="entity-list-row"
          emptyText={!bankAccount ? "Select a bank account, From Date, and To Date to view reconciliations." : "No vouchers found for this account and date range."}
          showSerial={false}
        />
      </div>
    </ModuleStateGuard>
  )
}

export default ManualReconcileSection

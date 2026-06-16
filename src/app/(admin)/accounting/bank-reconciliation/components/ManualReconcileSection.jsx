'use client'

import { useState, useMemo, useCallback } from 'react'
import { Row, Col, Form, Spinner, Card } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/FilterContainer'
import TableView from '@/components/TableView'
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
const ManualReconcileSection = ({ companyId, bankAccount, bankAccounts, uiPermissions }) => {
  const can = uiPermissions.reconcileEntry

  const [fromDate, setFromDate] = useState(monthAgo())
  const [toDate, setToDate] = useState(today())
  const [pendingOnly, setPendingOnly] = useState(true)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [passDates, setPassDates] = useState({})

  const accountLabel = useMemo(() => {
    const a = bankAccounts.find((x) => String(x.id) === String(bankAccount))
    if (!a) return ''
    const main = a.account_number || a.id
    return a.bank_name ? `${main} — ${a.bank_name}` : main
  }, [bankAccount, bankAccounts])

  const load = useCallback(async () => {
    if (!bankAccount) {
      showToast('Select a bank account first.', 'warning')
      return
    }
    try {
      setLoading(true)
      const res = await reconciliationApi.manual.loadVouchers({ bankAccount, fromDate, toDate, pendingOnly })
      setData(res)
      setSelected(new Set())
      const pd = {}
      ;(res.rows || []).forEach((r) => {
        pd[r.journal_line] = r.bank_pass_date || r.voucher_date || today()
      })
      setPassDates(pd)
    } catch (e) {
      showToast(`Failed to load vouchers: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [bankAccount, fromDate, toDate, pendingOnly])

  const rows = data?.rows || []
  const summary = data?.summary || {}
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
      await load()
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
      await load()
    } catch (e) {
      showToast(`Un-reconcile failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const openRecon = data?.open_reconciliation
  const closeReconciliation = async () => {
    if (!openRecon?.id) return
    if (!window.confirm(`Close this reconciliation? ${openRecon.cleared_count} reconciled voucher(s) will be finalized and locked.`)) return
    try {
      setBusy(true)
      await reconciliationApi.recons.close(openRecon.id)
      showToast('Reconciliation closed.', 'success')
      await load()
    } catch (e) {
      showToast(`Close failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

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
    can,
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
    <div className="p-3">
      <FilterContainer activeFilterCount={pendingOnly ? 1 : 0}>
        <Row className="g-2 align-items-end">
          <Col md={3}>
            <Form.Label className="small text-muted mb-1">Bank Account</Form.Label>
            <Form.Control
              plaintext
              readOnly
              value={accountLabel || 'Pick a bank account from the filter above'}
              className="border rounded px-2"
              style={{ height: '38px', lineHeight: '38px', paddingTop: 0, paddingBottom: 0 }}
            />
          </Col>
          <Col md={3}>
            <Form.Label className="small text-muted mb-1">From Date</Form.Label>
            <Form.Control type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} style={{ height: '38px' }} />
          </Col>
          <Col md={3}>
            <Form.Label className="small text-muted mb-1">To Date</Form.Label>
            <Form.Control type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} style={{ height: '38px' }} />
          </Col>
          <Col md={3} className="d-flex align-items-center justify-content-between pb-1 gap-2">
            <Form.Check
              type="checkbox"
              id="pending-only"
              label="Pending only"
              checked={pendingOnly}
              onChange={(e) => setPendingOnly(e.target.checked)}
            />
            <Button variant="primary" onClick={load} disabled={loading || !bankAccount} style={{ height: '38px' }}>
              {loading ? <Spinner size="sm" /> : <><IconifyIcon icon="solar:magnifer-broken" className="me-1" />Load</>}
            </Button>
          </Col>
        </Row>
      </FilterContainer>

      {data && (
        <Row className="g-2 mb-3">
          <StatCard label="Total" value={summary.total ?? 0} variant="info" />
          <StatCard label="Reconciled" value={summary.reconciled ?? 0} variant="success" />
          <StatCard label="Pending" value={summary.pending ?? 0} variant="warning" />
          <StatCard label="New" value={summary.new ?? 0} variant="secondary" />
          <Col xs={12} md={4}>
            <div className="text-center rounded py-2 px-2 bg-primary text-white h-100 d-flex flex-column justify-content-center">
              <div className="small text-uppercase opacity-75">Book Opening Balance</div>
              <div className="fw-bold fs-5">{formatAmount(data.book_opening_balance)}</div>
            </div>
          </Col>
        </Row>
      )}

      {data && (
        <div className="d-flex align-items-center gap-3 mb-2">
          {can.update && (
            <Button variant="success" size="sm" onClick={reconcileSelected} disabled={busy || selected.size === 0}>
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />Reconcile Selected
            </Button>
          )}
          <span className="text-muted small">{selected.size} of {selectable.length} selected</span>
          {can.update && openRecon && openRecon.cleared_count > 0 && (
            <Button variant="outline-primary" size="sm" className="ms-auto" onClick={closeReconciliation} disabled={busy}>
              <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />
              Close Reconciliation ({openRecon.cleared_count})
            </Button>
          )}
        </div>
      )}

      <Card className="border mb-2">
        <Card.Body className="p-0">
          <TableView
            data={rows}
            columns={columns}
            loading={loading}
            showSerial={false}
            emptyText={!data ? "Set a date range and click Load Vouchers." : "No vouchers found for this account and date range."}
          />
        </Card.Body>
      </Card>
    </div>
  )
}

export default ManualReconcileSection



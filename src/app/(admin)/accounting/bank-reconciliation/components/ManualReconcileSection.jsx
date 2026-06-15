'use client'

import { useState, useMemo, useCallback } from 'react'
import { Row, Col, Form, Button, Table, Spinner, Badge, Card } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { reconciliationApi, VOUCHER_STATUS_COLORS } from '../utils/reconciliationApi'

const today = () => new Date().toISOString().slice(0, 10)
const monthAgo = () => { const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 10) }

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
 * stamping a bank-pass date. No statement upload required; statement auto-matches
 * show up here as already-reconciled (shared cleared-lines store on the backend).
 */
const ManualReconcileSection = ({ bankAccount, bankAccounts, uiPermissions, showAlert }) => {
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
    if (!bankAccount) { showAlert('Select a bank account first.', 'warning'); return }
    try {
      setLoading(true)
      const res = await reconciliationApi.manual.loadVouchers({ bankAccount, fromDate, toDate, pendingOnly })
      setData(res)
      setSelected(new Set())
      const pd = {}
      ;(res.rows || []).forEach((r) => { pd[r.journal_line] = r.bank_pass_date || r.voucher_date || today() })
      setPassDates(pd)
    } catch (e) { showAlert(`Failed to load vouchers: ${e.message}`, 'danger') } finally { setLoading(false) }
  }, [bankAccount, fromDate, toDate, pendingOnly, showAlert])

  const rows = data?.rows || []
  const summary = data?.summary || {}
  const selectable = rows.filter((r) => r.status !== 'RECONCILED')
  const allSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.journal_line))

  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.journal_line)))
  const setPass = (id, v) => setPassDates((prev) => ({ ...prev, [id]: v }))

  const reconcileSelected = async () => {
    const items = [...selected].map((id) => ({ journal_line: id, bank_pass_date: passDates[id] }))
    if (!items.length) { showAlert('Select at least one voucher.', 'warning'); return }
    if (items.some((i) => !i.bank_pass_date)) { showAlert('Enter a bank pass date for every selected voucher.', 'warning'); return }
    try {
      setBusy(true)
      const res = await reconciliationApi.manual.reconcile(bankAccount, items)
      showAlert(`${res.reconciled} voucher(s) reconciled.`, 'success')
      await load()
    } catch (e) { showAlert(`Reconcile failed: ${e.message}`, 'danger') } finally { setBusy(false) }
  }

  const unreconcile = async (id) => {
    try {
      setBusy(true)
      await reconciliationApi.manual.unreconcile(bankAccount, [id])
      showAlert('Voucher un-reconciled.', 'success')
      await load()
    } catch (e) { showAlert(`Un-reconcile failed: ${e.message}`, 'danger') } finally { setBusy(false) }
  }

  const openRecon = data?.open_reconciliation
  const closeReconciliation = async () => {
    if (!openRecon?.id) return
    if (!window.confirm(`Close this reconciliation? ${openRecon.cleared_count} reconciled voucher(s) will be finalized and locked.`)) return
    try {
      setBusy(true)
      await reconciliationApi.recons.close(openRecon.id)
      showAlert('Reconciliation closed.', 'success')
      await load()
    } catch (e) { showAlert(`Close failed: ${e.message}`, 'danger') } finally { setBusy(false) }
  }

  return (
    <div className="p-3">
      <Card className="mb-3">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <Form.Label className="small text-muted mb-1">Bank Account <span className="text-danger">*</span></Form.Label>
              <Form.Control plaintext readOnly value={accountLabel || 'Pick a bank account from the filter above'} className="border rounded px-2" />
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted mb-1">From Date</Form.Label>
              <Form.Control type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted mb-1">To Date</Form.Label>
              <Form.Control type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </Col>
            <Col md={2} className="pb-1">
              <Form.Check type="checkbox" id="pending-only" label="Pending only" checked={pendingOnly}
                onChange={(e) => setPendingOnly(e.target.checked)} />
            </Col>
            <Col md={2} className="d-grid">
              <Button variant="primary" onClick={load} disabled={loading || !bankAccount}>
                {loading ? <Spinner size="sm" /> : <><IconifyIcon icon="solar:magnifer-broken" className="me-1" />Load Vouchers</>}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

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
          {uiPermissions.canUpdate && (
            <Button variant="success" size="sm" onClick={reconcileSelected} disabled={busy || selected.size === 0}>
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />Reconcile Selected
            </Button>
          )}
          <span className="text-muted small">{selected.size} of {selectable.length} selected</span>
          {uiPermissions.canUpdate && openRecon && openRecon.cleared_count > 0 && (
            <Button variant="outline-primary" size="sm" className="ms-auto" onClick={closeReconciliation} disabled={busy}>
              <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />
              Close Reconciliation ({openRecon.cleared_count})
            </Button>
          )}
        </div>
      )}

      <div className="table-responsive">
        <Table className="align-middle table-bordered mb-0" size="sm">
          <thead className="bg-light-subtle">
            <tr>
              <th style={{ width: 36 }}>
                <Form.Check type="checkbox" checked={allSelected} onChange={toggleAll} disabled={selectable.length === 0} />
              </th>
              <th>Voucher Date</th>
              <th>V-NO</th>
              <th>Code</th>
              <th>Acc Name</th>
              <th>Particular</th>
              <th className="text-end">Debit</th>
              <th className="text-end">Credit</th>
              <th style={{ width: 150 }}>Bank Pass Date</th>
              <th className="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={10} className="text-center py-4"><Spinner animation="border" variant="primary" size="sm" /></td></tr>
            ) : !data ? (
              <tr><td colSpan={10} className="text-center text-muted py-4">Set a date range and click <strong>Load Vouchers</strong>.</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={10} className="text-center text-muted py-4">No vouchers found for this account and date range.</td></tr>
            ) : rows.map((r) => {
              const reconciled = r.status === 'RECONCILED'
              return (
                <tr key={r.journal_line} className={selected.has(r.journal_line) ? 'table-active' : undefined}>
                  <td>
                    {reconciled ? (
                      <IconifyIcon icon="solar:lock-keyhole-bold" className="text-success" />
                    ) : (
                      <Form.Check type="checkbox" checked={selected.has(r.journal_line)} onChange={() => toggle(r.journal_line)} />
                    )}
                  </td>
                  <td className="text-nowrap">{r.voucher_date}</td>
                  <td className="text-nowrap">{r.voucher_no}</td>
                  <td className="text-nowrap">{r.account_code}</td>
                  <td>{r.account_name}</td>
                  <td className="text-truncate" style={{ maxWidth: 220 }} title={r.particular}>{r.particular}</td>
                  <td className="text-end">{formatAmount(r.debit)}</td>
                  <td className="text-end">{formatAmount(r.credit)}</td>
                  <td>
                    {reconciled ? (
                      <span className="text-muted">{r.bank_pass_date}</span>
                    ) : (
                      <Form.Control type="date" size="sm" value={passDates[r.journal_line] || ''}
                        onChange={(e) => setPass(r.journal_line, e.target.value)} />
                    )}
                  </td>
                  <td className="text-center text-nowrap">
                    <Badge bg={VOUCHER_STATUS_COLORS[r.status] || 'secondary'}>{r.status}</Badge>
                    {reconciled && uiPermissions.canUpdate && (
                      <Button variant="link" size="sm" className="p-0 ms-2 text-danger" title="Un-reconcile"
                        onClick={() => unreconcile(r.journal_line)} disabled={busy}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </div>
    </div>
  )
}

export default ManualReconcileSection

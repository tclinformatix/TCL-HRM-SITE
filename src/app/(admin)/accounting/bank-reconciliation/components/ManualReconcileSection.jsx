'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form, Card, Alert } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import useUrlFilter from '@/hooks/useUrlFilter'
import { formatAmount } from '@/utils/numberFormatter'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useManualReconciliationTableConfig } from '../hooks/useManualReconciliationTableConfig'
import { showToast } from '@/utils/toast'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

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
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const fromDate = searchParams.get('from_date') || monthAgo()
  const toDate = searchParams.get('to_date') || today()
  const pendingOnly = searchParams.get('pending_only') !== '0'
  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [passDates, setPassDates] = useState({})
  const [page, setPage] = useState({ currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalData: 0 })

  const load = useCallback(async () => {
    if (!bankAccount) {
      return
    }
    try {
      setLoading(true)
      setSelected(new Set())
      const res = await reconciliationApi.manual.loadVouchers({
        companyId,
        bankAccount,
        fromDate,
        toDate,
        pendingOnly,
        page: pageNo,
        pageSize,
      })
      setData(res)
      const p = res?.pagination || {}
      setPage({
        currentPage: p.current_page ?? 1,
        totalPage: p.total_pages ?? 1,
        previousPage: p.previous_page ?? null,
        nextPage: p.next_page ?? null,
        totalData: p.total_count ?? 0,
      })
      const pd = {}
      res?.results?.forEach?.((r) => {
        pd[r.journal_line] = r.bank_pass_date || r.voucher_date || today()
      })
      setPassDates(pd)
    } catch (e) {
      showToast(`Failed to load vouchers: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, bankAccount, fromDate, toDate, pendingOnly, pageNo, pageSize])

  useEffect(() => {
    if (bankAccount && companyId) {
      load()
    }
  }, [companyId, bankAccount, fromDate, toDate, pendingOnly, pageNo, pageSize, load])

  useEffect(() => {
    if (!bankAccount) {
      setData(null)
    }
  }, [bankAccount])

  const rows = data?.results || []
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
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">From Date</Form.Label>
            <Form.Control
              type="date"
              value={fromDate}
              onChange={(e) => patchUrl({ from_date: e.target.value, page: '1' })}
              style={{ height: '38px' }}
            />
          </Col>
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">To Date</Form.Label>
            <Form.Control
              type="date"
              value={toDate}
              onChange={(e) => patchUrl({ to_date: e.target.value, page: '1' })}
              style={{ height: '38px' }}
            />
          </Col>
          <Col md={4} className="pb-2">
            <Form.Check
              type="checkbox"
              id="pending-only"
              label="Pending only"
              checked={pendingOnly}
              onChange={(e) => patchUrl({ pending_only: e.target.checked ? '1' : '0', page: '1' })}
            />
          </Col>
        </Row>
      </FilterContainer>

      {!bankAccount && (
        <Alert variant="info" className="mb-3">
          Select a Bank Account, From Date, To Date to View Reconciliations.
        </Alert>
      )}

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
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="text-muted small">{selected.size} of {selectable.length} selected</span>
          {can.update && (
            <Button variant="success" size="sm" onClick={reconcileSelected} disabled={busy || selected.size === 0}>
              <IconifyIcon icon="solar:check-circle-broken" className="" />Reconcile Selected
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
            srStartsFrom={Number((pageNo - 1) * pageSize)}
            emptyText={!data ? "Select a bank account, From Date, and To Date to view reconciliations." : "No vouchers found for this account and date range."}
          />
          {!loading && page.totalData > 0 && (
            <div className="p-3 border-top">
              <PaginationBar
                info={page}
                onPage={(p) => patchUrl({ page: String(p) })}
                pageSize={pageSize}
                onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                disabled={loading}
              />
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  )
}

export default ManualReconcileSection



'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Button from '@/components/ui/AppButton';
import { useRouter } from 'next/navigation'
import { Badge, Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import PaymentModal from '../modals/PaymentModal'
import PaymentActionModal from '../modals/PaymentActionModal'
import { paymentApi } from '../utils/paymentApi'
import { toArray, parsePagination, fmt, STATUS_COLORS, PAYMENT_STATUSES, PAYMENT_TYPES, allowedActions } from '../utils/helper'

/**
 * Payment register — create, lifecycle transitions and a detail drill-down.
 * Approve/Reject are intentionally absent here: they run through the dynamic
 * signatory engine on the detail page (SignatoryCard).
 */
const PaymentTableSection = ({ companyId, bankAccounts, uiPermissions, showAlert }) => {
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [status, setStatus] = useState('')
  const [paymentType, setPaymentType] = useState('')
  const [search, setSearch] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [action, setAction] = useState(null) // { payment, key, needs, label }
  const [busy, setBusy] = useState(false)

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const res = await paymentApi.payments.fetch({
 company: companyId,
status,
paymentType,
page,
pageSize 
})
      setItems(toArray(res?.results ?? res?.data ?? res))
      setPagination(parsePagination(res))
    } catch (e) {
      showAlert(`Failed to load payments: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, status, paymentType, page, pageSize]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1) }, [companyId, status, paymentType])
  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const openDetail = (r) => router.push(`/accounting/payment-management/${r.id}?company=${companyId}`)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((p) =>
      [p.payment_no, p.payee_name].some((v) => v?.toLowerCase?.().includes(q)),
    )
  }, [items, search])

  const runSimpleAction = async (payment, key) => {
    try {
      setBusy(true)
      await paymentApi.payments[key](payment.id)
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (payment, act) => {
    if (act.needs) setAction({
 payment,
...act 
})
    else runSimpleAction(payment, act.key)
  }

  const columns = [
    {
 key: 'payment_no',
header: 'Payment No',
render: (r) => <strong>{r.payment_no}</strong> 
},
    {
      key: 'payment_type',
header: 'Type',
      render: (r) => <Badge bg="light" className="text-dark">{r.payment_type_display || r.payment_type}</Badge>,
    },
    {
 key: 'payee',
header: 'Payee',
render: (r) => r.payee_name || '—' 
},
    {
 key: 'bank_account_number',
header: 'Bank A/C',
render: (r) => r.bank_account_number || '—' 
},
    {
 key: 'amount',
header: 'Amount',
render: (r) => <span className="fw-semibold">{fmt(r.amount)}</span> 
},
    {
 key: 'payment_date',
header: 'Date' 
},
    {
      key: 'status',
header: 'Status',
      render: (r) => <Badge bg={STATUS_COLORS[r.status] || 'secondary'}>{r.status_display || r.status}</Badge>,
    },
    {
      key: 'actions',
header: 'Actions',
style: { width: 220 },
      render: (r) => {
        const acts = uiPermissions.canUpdate ? allowedActions(r) : []
        return (
          <div className="d-flex gap-1 flex-wrap">
            <Button variant="soft-secondary" size="sm" title="View / Approve" onClick={() => openDetail(r)}>
              <IconifyIcon icon="solar:eye-broken" />
            </Button>
            {acts.slice(0, 3).map((a) => (
              <Button key={a.key} variant={a.variant} size="sm" title={a.label} disabled={busy}
                onClick={() => handleAction(r, a)}>
                <IconifyIcon icon={a.icon} />
              </Button>
            ))}
            {acts.length > 3 && (
              <Dropdown>
                <Dropdown.Toggle variant="soft-secondary" size="sm" className="btn-icon" />
                <Dropdown.Menu align="end">
                  {acts.slice(3).map((a) => (
                    <Dropdown.Item key={a.key} disabled={busy} onClick={() => handleAction(r, a)}>
                      <IconifyIcon icon={a.icon} className="me-2" />{a.label}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <>
      {/* secondary filter row */}
      <div className="px-3 pt-3 d-flex gap-2 flex-wrap align-items-center">
        <select className="form-select form-select-sm w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {PAYMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="form-select form-select-sm w-auto" value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
          <option value="">All types</option>
          {PAYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by payment no or payee…"
        emptyIcon="solar:wallet-money-broken"
        emptyTitle="No payments"
        emptySubtitle="Record a supplier payment to settle open payables."
        footerNote={`Showing ${filtered.length} of ${pagination.totalRecords} payment(s)`}
        pagination={pagination}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        rightActions={uiPermissions.canCreate ? (
          <Button variant="primary" onClick={() => setShowCreate(true)}>
            <IconifyIcon icon="solar:plus-broken" className="" /> New Payment
          </Button>
        ) : null}
      />

      <PaymentModal
        show={showCreate}
        companyId={companyId}
        bankAccounts={bankAccounts}
        onHide={() => setShowCreate(false)}
        onSaved={(payment) => {
          setShowCreate(false)
          fetchData()
          if (payment?.id) openDetail(payment)
        }}
        showAlert={showAlert}
      />

      <PaymentActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchData() }}
        showAlert={showAlert}
      />
    </>
  )
}

export default PaymentTableSection

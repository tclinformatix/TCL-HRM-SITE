'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Button from '@/components/ui/AppButton';
import { useRouter } from 'next/navigation'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../../accounting/accounting-configuration/shared/DataTablePanel'
import VendorBillModal from '../modals/VendorBillModal'
import VendorBillActionModal from '../modals/VendorBillActionModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import { vendorBillApi } from '../utils/vendorBillApi'
import { toArray, parsePagination, fmt, STATUS_COLORS, MATCH_COLORS, BILL_STATUSES, MATCH_STATUSES, allowedActions } from '../utils/helper'

/**
 * Vendor Bill register — create from GRN lines, lifecycle transitions, detail drill-down.
 */
const VendorBillTableSection = ({ companyId, suppliers, uiPermissions, showAlert }) => {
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
  const [matchStatus, setMatchStatus] = useState('')
  const [search, setSearch] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [action, setAction] = useState(null)
  const [busy, setBusy] = useState(false)
  const [historyRecord, setHistoryRecord] = useState(null)
  const historyModal = useModal()
  const modelHistoryModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await vendorBillApi.bills.fetch({
 status,
matchStatus,
page,
pageSize 
})
      setItems(toArray(res?.results ?? res?.data ?? res))
      setPagination(parsePagination(res))
    } catch (e) {
      showAlert(`Failed to load vendor bills: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [status, matchStatus, page, pageSize]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1) }, [status, matchStatus])
  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const openDetail = (r) => router.push(`/procurement-management/vendor-bill/${r.id}?company=${companyId}`)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((b) =>
      [b.bill_no, b.supplier_invoice_no, b.supplier_name, b.po_no].some((v) => v?.toLowerCase?.().includes(q)),
    )
  }, [items, search])

  const runSimpleAction = async (bill, key) => {
    try {
      setBusy(true)
      await vendorBillApi.bills[key](bill.id, {})
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (bill, act) => {
    if (act.needs) {
      // reject / reverse need extra input → dedicated modal
      setAction({
 bill,
...act 
})
    } else {
      // submit-for-approval → confirm first (this path previously silently no-op'd)
      triggerConfirm({
        actionName: act.label,
        variant: 'primary',
        message: `Submit bill ${bill.bill_no} for approval? This starts the signatory approval chain.`,
        onConfirm: () => runSimpleAction(bill, act.key),
      })
    }
  }

  const openHistory = (bill) => { setHistoryRecord(bill); historyModal.show() }

  const columns = [
    {
 key: 'bill_no',
header: 'Bill No',
render: (r) => <strong>{r.bill_no}</strong> 
},
    {
 key: 'supplier_invoice_no',
header: 'Invoice No',
render: (r) => r.supplier_invoice_no || '—' 
},
    {
 key: 'supplier_name',
header: 'Supplier',
render: (r) => r.supplier_name || '—' 
},
    {
 key: 'po_no',
header: 'PO',
render: (r) => r.po_no || '—' 
},
    {
 key: 'total_payable',
header: 'Payable',
render: (r) => <span className="fw-semibold">{fmt(r.total_payable)}</span> 
},
    {
      key: 'match_status',
header: 'Match',
      render: (r) => <Badge bg={MATCH_COLORS[r.match_status] || 'secondary'}>{r.match_status_display || r.match_status || '—'}</Badge>,
    },
    {
      key: 'status',
header: 'Status',
      render: (r) => <Badge bg={STATUS_COLORS[r.status] || 'secondary'}>{r.status_display || r.status}</Badge>,
    },
    {
      key: 'actions',
header: 'Actions',
style: { width: 200 },
      render: (r) => {
        const acts = uiPermissions.canUpdate ? allowedActions(r) : []
        return (
          <div className="d-flex gap-1 flex-wrap">
            <Button variant="soft-secondary" size="sm" title="View" onClick={() => openDetail(r)}>
              <IconifyIcon icon="solar:eye-broken" />
            </Button>
            {uiPermissions.canAuditView && (
              <Button variant="soft-secondary" size="sm" title="History" onClick={() => openHistory(r)}>
                <IconifyIcon icon="solar:history-broken" />
              </Button>
            )}
            {acts.map((a) => (
              <Button key={a.key} variant={a.variant} size="sm" title={a.label} disabled={busy}
                onClick={() => handleAction(r, a)}>
                <IconifyIcon icon={a.icon} />
              </Button>
            ))}
          </div>
        )
      },
    },
  ]

  return (
    <>
      <div className="px-3 pt-3 d-flex gap-2 flex-wrap align-items-center">
        <select className="form-select form-select-sm w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {BILL_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="form-select form-select-sm w-auto" value={matchStatus} onChange={(e) => setMatchStatus(e.target.value)}>
          <option value="">All match states</option>
          {MATCH_STATUSES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by bill / invoice / supplier / PO…"
        emptyIcon="solar:bill-list-broken"
        emptyTitle="No vendor bills"
        emptySubtitle="Create a bill from received (GRN) goods to book the payable."
        footerNote={`Showing ${filtered.length} of ${pagination.totalRecords} bill(s)`}
        pagination={pagination}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        rightActions={(
          <div className="d-flex gap-2">
            <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={modelHistoryModal.show} />
            {uiPermissions.canCreate && (
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <IconifyIcon icon="solar:plus-broken" className="" /> New Vendor Bill
              </Button>
            )}
          </div>
        )}
      />

      <VendorBillModal
        show={showCreate}
        companyId={companyId}
        suppliers={suppliers}
        onHide={() => setShowCreate(false)}
        onSaved={(bill) => {
          setShowCreate(false)
          fetchData()
          if (bill?.id) openDetail(bill)
        }}
        showAlert={showAlert}
      />

      <VendorBillActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchData() }}
        showAlert={showAlert}
      />

      <ActionConfirmModal {...confirmModalProps} submitting={busy} />

      <RecordHistoryModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={() => vendorBillApi.bills.getHistory(historyRecord?.id)}
        modelName={`Vendor Bill: ${historyRecord?.bill_no || ''}`}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={() => vendorBillApi.bills.getHistory()}
        modelName="Vendor Bill"
      />
    </>
  )
}

export default VendorBillTableSection

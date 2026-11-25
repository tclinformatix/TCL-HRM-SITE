'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import NewInvoiceModal from '@/components/sales/NewInvoiceModal'
import DirectInvoiceModal from '@/components/sales/DirectInvoiceModal'
import { salesInvoiceApi } from '@/components/sales/salesApi'
import { INVOICE_SOURCES, INVOICE_STATUSES, PAYMENT_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

const CreateInvoice = ({ show, onHide, company }) => {
  const router = useRouter()
  const [direct, setDirect] = useState(false)
  const open = (invoice) => router.push(`/sales-management/sales-invoices/${invoice.id}?company=${company}`)
  return (
    <>
      <NewInvoiceModal show={show && !direct} onHide={onHide} companyId={company} onCreated={open} onDirect={() => setDirect(true)} />
      <DirectInvoiceModal show={show && direct} onHide={() => { setDirect(false); onHide() }} companyId={company}
        onSaved={(res) => { setDirect(false); if (res?.data?.id || res?.id) open(res.data || res); else onHide() }} />
    </>
  )
}

const SalesInvoicesPage = () => {
  const columns = useMemo(() => [
    { key: 'invoice_no', label: 'Invoice', width: 180, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200, underlineOnHover: true },
    { key: 'source', label: 'Source', width: 160, render: (v) => labelOf(INVOICE_SOURCES, v) },
    { key: 'document_date', label: 'Date', width: 110 },
    { key: 'due_date', label: 'Due', width: 110, render: (v, r) => <span className={r.is_overdue ? 'text-danger fw-semibold' : ''}>{v || '—'}</span> },
    { key: 'grand_total', label: 'Total', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'open_amount', label: 'Open', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'payment_status', label: 'Payment', width: 140, align: 'center', render: (v, r) => (r.status === 'POSTED' ? <StatusBadge value={r.is_overdue ? 'overdue' : v} status_display={r.is_overdue ? 'Overdue' : labelOf(PAYMENT_STATUSES, v)} /> : '—') },
    { key: 'status', label: 'Status', width: 150, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(INVOICE_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="sales-invoices" title="Sales Invoices" tableTitle="All Sales Invoices" icon="solar:bill-list-broken"
      basePath="/sales-management/sales-invoices" api={salesInvoiceApi} columns={columns} createLabel="New Invoice"
      filters={[{ key: 'source', label: 'Sources', options: INVOICE_SOURCES }, { key: 'status', label: 'Statuses', options: INVOICE_STATUSES },
        { key: 'payment_status', label: 'Payment', options: PAYMENT_STATUSES }]}
      searchPlaceholder="Search number, customer, reference…" emptyText="No Sales Invoices Found."
      renderCreate={({ show, onHide, company }) => <CreateInvoice show={show} onHide={onHide} company={company} />}
    />
  )
}

export default SalesInvoicesPage

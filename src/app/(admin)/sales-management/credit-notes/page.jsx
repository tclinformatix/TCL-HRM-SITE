'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { NoteModal } from '@/components/sales/NoteModals'
import { creditNoteApi } from '@/components/sales/salesApi'
import { CREDIT_NOTE_REASONS, NOTE_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

const CreditNotesPage = () => {
  const columns = useMemo(() => [
    { key: 'note_no', label: 'Note', width: 180, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200, underlineOnHover: true },
    { key: 'reason', label: 'Reason', width: 170, render: (v) => labelOf(CREDIT_NOTE_REASONS, v) },
    { key: 'document_date', label: 'Date', width: 110 },
    { key: 'invoice_no', label: 'Invoice', width: 170, render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'grand_total', label: 'Total', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'unapplied_amount', label: 'Unapplied', width: 130, align: 'end', render: (v, r) => (r.status === 'POSTED' ? <span className="font-monospace">{money(v)}</span> : '—') },
    { key: 'status', label: 'Status', width: 150, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(NOTE_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="credit-notes" title="Credit Notes" tableTitle="All Credit Notes" icon="solar:card-recive-broken"
      basePath="/sales-management/credit-notes" api={creditNoteApi} columns={columns} createLabel="New Credit Note"
      filters={[{ key: 'reason', label: 'Reasons', options: CREDIT_NOTE_REASONS }, { key: 'status', label: 'Statuses', options: NOTE_STATUSES }]}
      searchPlaceholder="Search number, customer, reference…" emptyText="No Credit Notes Found."
      renderCreate={({ show, onHide, company, onSaved }) => <NoteModal kind="credit" show={show} onHide={onHide} companyId={company} onSaved={onSaved} />}
    />
  )
}

export default CreditNotesPage

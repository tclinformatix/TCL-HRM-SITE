'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { NoteModal } from '@/components/sales/NoteModals'
import { debitNoteApi } from '@/components/sales/salesApi'
import { DEBIT_NOTE_REASONS, NOTE_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

const DebitNotesPage = () => {
  const columns = useMemo(() => [
    { key: 'note_no', label: 'Note', width: 180, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200, underlineOnHover: true },
    { key: 'reason', label: 'Reason', width: 170, render: (v) => labelOf(DEBIT_NOTE_REASONS, v) },
    { key: 'document_date', label: 'Date', width: 110 },
    { key: 'invoice_no', label: 'Invoice', width: 170, render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'grand_total', label: 'Total', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'due_date', label: 'Due', width: 110, render: (v) => v || '—' },
    { key: 'open_amount', label: 'Open', width: 130, align: 'end', render: (v, r) => (r.status === 'POSTED' ? <span className="font-monospace">{money(v)}</span> : '—') },
    { key: 'status', label: 'Status', width: 150, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(NOTE_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="debit-notes" title="Debit Notes" tableTitle="All Debit Notes" icon="solar:card-send-broken"
      basePath="/sales-management/debit-notes" api={debitNoteApi} columns={columns} createLabel="New Debit Note"
      filters={[{ key: 'reason', label: 'Reasons', options: DEBIT_NOTE_REASONS }, { key: 'status', label: 'Statuses', options: NOTE_STATUSES }]}
      searchPlaceholder="Search number, customer, reference…" emptyText="No Debit Notes Found."
      renderCreate={({ show, onHide, company, onSaved }) => <NoteModal kind="debit" show={show} onHide={onHide} companyId={company} onSaved={onSaved} />}
    />
  )
}

export default DebitNotesPage

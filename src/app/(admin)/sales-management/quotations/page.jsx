'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import QuotationModal from '@/components/sales/QuotationModal'
import { quotationApi } from '@/components/sales/salesApi'
import { QUOTATION_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

const QuotationsPage = () => {
  const columns = useMemo(() => [
    { key: 'display_no', label: 'Quotation', width: 190, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 230, underlineOnHover: true },
    { key: 'document_date', label: 'Date', width: 110 },
    { key: 'valid_until', label: 'Valid Until', width: 120, render: (v, r) => <span className={r.is_expired ? 'text-danger' : ''}>{v}</span> },
    { key: 'salesperson_name', label: 'Salesperson', width: 150 },
    { key: 'grand_total', label: 'Total', width: 140, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'status', label: 'Status', width: 150, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(QUOTATION_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="quotations" title="Quotations" tableTitle="All Quotations" icon="solar:document-text-broken"
      basePath="/sales-management/quotations" api={quotationApi} columns={columns} createLabel="New Quotation"
      filters={[{ key: 'status', label: 'Statuses', options: QUOTATION_STATUSES }]}
      searchPlaceholder="Search number, customer, reference…" emptyText="No Quotations Found."
      renderCreate={({ show, onHide, company, onSaved }) => <QuotationModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />}
    />
  )
}

export default QuotationsPage

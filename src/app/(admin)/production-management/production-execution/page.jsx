'use client'

import { useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import StatusBadge from '@/components/ui/StatusBadge'
import CardTabs from '@/components/ui/CardTabs'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { operationLogApi, productionIssueApi, productionReceiptApi } from '@/components/production/productionApi'
import { ISSUE_KINDS, ISSUE_STATUSES, RECEIPT_STATUSES, labelOf, money } from '@/components/production/productionHelpers'
import useUrlFilter from '@/hooks/useUrlFilter'

const ORDERS = '/production-management/production-orders'
const LOG_STATUSES = [{ value: 'POSTED', label: 'Posted' }, { value: 'CANCELLED', label: 'Cancelled' }]
const order = { key: 'order_no', label: 'Order', width: 190, render: (v, r) => <span className="font-monospace">{v} <span className="text-muted fs-11">{r.order_item}</span></span> }
const status = (options) => ({ key: 'status', label: 'Status', width: 140, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(options, v)} /> })

/** Issues, operation logs and receipts across every order; issues and logs open their order, receipts their own page. */
const VIEWS = {
  issues: {
    title: 'All Issues & Returns',
    api: productionIssueApi,
    icon: 'solar:box-minimalistic-broken',
    emptyText: 'No Issues Found.',
    pathFor: (r) => `${ORDERS}/${r.order}`,
    filters: [{ key: 'kind', label: 'Kinds', options: ISSUE_KINDS }, { key: 'status', label: 'Statuses', options: ISSUE_STATUSES }],
    columns: [
      { key: 'issue_no', label: 'No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> }, order,
      { key: 'kind', label: 'Kind', width: 170, render: (v, r) => `${labelOf(ISSUE_KINDS, v)}${r.receipt_no ? ' (backflush)' : ''}` },
      { key: 'issue_date', label: 'Date', width: 110 },
      { key: 'total_value', label: 'Value', width: 120, align: 'end', render: (v) => money(v) },
      { key: 'voucher', label: 'Voucher', width: 150, render: (v) => v?.doc_no || '—' }, status(ISSUE_STATUSES),
    ],
  },
  logs: {
    title: 'All Operation Logs',
    api: operationLogApi,
    icon: 'solar:clock-circle-broken',
    emptyText: 'No Logs Found.',
    pathFor: (r) => `${ORDERS}/${r.order}`,
    filters: [{ key: 'status', label: 'Statuses', options: LOG_STATUSES }],
    columns: [
      { key: 'log_no', label: 'No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> }, order,
      { key: 'operation_name', label: 'Operation', width: 200, render: (v, r) => `${r.operation_sequence} · ${v} @ ${r.work_center_name}` },
      { key: 'log_date', label: 'Date', width: 110 },
      { key: 'labour_hours', label: 'Labour h', width: 100, align: 'end', render: (v) => Number(v) },
      { key: 'machine_hours', label: 'Machine h', width: 100, align: 'end', render: (v) => Number(v) },
      { key: 'total_amount', label: 'Absorbed', width: 120, align: 'end', render: (v) => money(v) }, status(LOG_STATUSES),
    ],
  },
  receipts: {
    title: 'All Production Receipts',
    api: productionReceiptApi,
    icon: 'solar:inbox-in-broken',
    emptyText: 'No Receipts Found.',
    pathFor: (r) => `/production-management/production-execution/receipts/${r.id}`,
    filters: [{ key: 'status', label: 'Statuses', options: RECEIPT_STATUSES }],
    columns: [
      { key: 'receipt_no', label: 'No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> }, order,
      { key: 'receipt_date', label: 'Date', width: 110 },
      { key: 'warehouse_name', label: 'Store', width: 160 },
      { key: 'qc_required', label: 'QC', width: 90, align: 'center', render: (v) => (v ? 'Required' : '—') },
      { key: 'total_value', label: 'Value', width: 120, align: 'end', render: (v) => money(v) }, status(RECEIPT_STATUSES),
    ],
  },
}

const ProductionExecutionPage = () => {
  const view = useSearchParams().get('view') || 'issues'
  const patchUrl = useUrlFilter()
  const config = VIEWS[view] || VIEWS.issues
  const toolbar = useMemo(() => (
    <CardTabs activeKey={view} onSelect={(key) => patchUrl({ view: key, kind: '', status: '' })} tabs={[
      { eventKey: 'issues', label: 'Issues & Returns', icon: 'solar:box-minimalistic-broken' },
      { eventKey: 'logs', label: 'Operation Logs', icon: 'solar:clock-circle-broken' },
      { eventKey: 'receipts', label: 'Receipts', icon: 'solar:inbox-in-broken' },
    ]} />
  ), [view, patchUrl])

  return (
    <SalesDocumentList key={view}
      feature="production-execution" title="Production Execution" tableTitle={config.title} icon={config.icon}
      subName="Production Management" basePath={ORDERS} pathFor={config.pathFor} api={config.api} columns={config.columns}
      filters={config.filters} searchPlaceholder="Search number or order…" emptyText={config.emptyText} toolbar={toolbar}
    />
  )
}

export default ProductionExecutionPage

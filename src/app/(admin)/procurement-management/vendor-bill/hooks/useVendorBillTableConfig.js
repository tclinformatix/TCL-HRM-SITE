import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import { fmt, MATCH_COLORS, STATUS_COLORS } from '../utils/helper'

export const useVendorBillTableConfig = ({
  canUpdate,
  actionKey,
  onView,
  onLifecycleAction,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'bill_no',
        label: 'Bill No',
        width: 170,
        whiteSpace: 'normal',
        underlineOnHover: true,
        copyable: true,
        render: (value) => <span className="font-monospace fs-14 text-secondary">{value || '—'}</span>,
      },
      {
        key: 'supplier_invoice_no',
        label: 'Invoice No',
        width: 150,
        whiteSpace: 'normal',
        copyable: true,
        render: (value) => <span className="font-monospace fs-14">{value || '—'}</span>,
      },
      {
        key: 'supplier_name',
        label: 'Supplier',
        width: 190,
        whiteSpace: 'normal',
        render: (value) => <span className="text-dark fw-medium text-wrap">{value || '—'}</span>,
      },
      {
        key: 'po_no',
        label: 'PO No',
        width: 140,
        whiteSpace: 'normal',
        copyable: true,
        render: (value) => <span className="font-monospace fs-14">{value || '—'}</span>,
      },
      {
        key: 'total_payable',
        label: 'Payable',
        align: 'end',
        width: 130,
        render: (value) => <span className="fw-bold text-dark font-monospace">{fmt(value)}</span>,
      },
      {
        key: 'match_status',
        label: 'Match Status',
        align: 'center',
        width: 130,
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row.match_status_display}
            variant={MATCH_COLORS[value]}
          />
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 130,
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row.status_display}
            variant={STATUS_COLORS[value]}
          />
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'submitApproval',
        label: 'Submit for Approval',
        title: 'Submit for Approval',
        icon: 'solar:arrow-right-up-broken',
        variant: 'soft-primary',
        visible: canUpdate,
        visibleWhen: (bill) => bill.status === 'DRAFT',
        loading: (bill) => actionKey === `${bill.id}:submitApproval`,
        onClick: (bill) => onLifecycleAction(bill, 'submitApproval'),
      },
      {
        key: 'reject',
        label: 'Reject',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: canUpdate,
        visibleWhen: (bill) => ['DRAFT', 'PENDING_APPROVAL'].includes(bill.status),
        onClick: (bill) => onLifecycleAction(bill, 'reject'),
      },
      {
        key: 'reverse',
        label: 'Reverse',
        icon: 'solar:undo-left-round-broken',
        variant: 'soft-danger',
        visible: canUpdate,
        visibleWhen: (bill) => bill.status === 'POSTED',
        onClick: (bill) => onLifecycleAction(bill, 'reverse'),
      },
      {
        // Per-record audit trail. Visibility handled by TableView via can.auditView.
        key: 'history',
        onClick: onHistory,
      },
    ],
    [actionKey, canUpdate, onLifecycleAction, onView, onHistory],
  )

  return {
    columns,
    actions,
  }
}

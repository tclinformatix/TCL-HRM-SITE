import { useMemo } from 'react';
import { LIST_ACTIONS, StatusBadge, defineColumn, formatAmount, formatDateText, makeTextColumn } from '@/core';
import {
  OPEN_ITEM_KINDS,
  WRITE_OFF_REASONS,
  WRITE_OFF_STATUSES,
  labelOf,
} from '@/components/sales/salesHelpers';

export function useWriteOffTableConfig({
  can,
  currentEmployeeId = null,
  onOpenCustomer,
  onConfirmAction,
  onReverseAction,
} = {}) {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'document_no',
        label: 'Write-off',
        width: 170,
        render: (v) => <span className="font-monospace">{v || '—'}</span>,
      }),
      makeTextColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 200,
      }),
      defineColumn({
        key: 'target_reference',
        label: 'Item',
        width: 200,
        render: (v, r) => (
          <>
            <span className="font-monospace">{v || '—'}</span>{' '}
            <span className="text-muted fs-11">
              {OPEN_ITEM_KINDS[r?.kind] || r?.kind}
            </span>
          </>
        ),
      }),
      defineColumn({
        key: 'write_off_date',
        label: 'Date',
        width: 120,
        render: (v) => (v ? formatDateText(v) : '—'),
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        width: 190,
        render: (v) => labelOf(WRITE_OFF_REASONS, v),
      }),
      defineColumn({
        key: 'amount',
        label: 'Amount',
        width: 130,
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      }),
      makeTextColumn({
        key: 'created_by',
        label: 'Raised By',
        width: 160,
      }),
      defineColumn({
        key: 'voucher_no',
        label: 'Voucher',
        width: 150,
        render: (v) => (v ? <span className="font-monospace">{v}</span> : '—'),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(WRITE_OFF_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      'view',
      {
        key: 'customer',
        label: 'Customer Collections',
        icon: 'solar:user-circle-broken',
        variant: 'soft-primary',
        visible: () => Boolean(onOpenCustomer),
        onClick: (row) => onOpenCustomer?.(row),
      },
      LIST_ACTIONS.HISTORY,
      {
        key: 'cancel',
        label: 'Cancel',
        visible: (row) => row.status === 'DRAFT' && Boolean(can?.cancel),
        onClick: (row) => onConfirmAction?.({ row, path: 'cancel' }),
      },
      {
        key: 'reverse',
        label: 'Reverse',
        visible: (row) => row.status === 'POSTED' && Boolean(can?.reverse),
        onClick: (row) => onReverseAction?.(row),
      },
      {
        key: 'approve',
        label: 'Post',
        visible: (row) =>
          row.status === 'DRAFT' &&
          Boolean(can?.approve) &&
          row.created_by_id !== currentEmployeeId,
        onClick: (row) => onConfirmAction?.({ row, path: 'post' }),
      },
    ],
    [can?.cancel, can?.reverse, can?.approve, currentEmployeeId, onConfirmAction, onOpenCustomer, onReverseAction]
  );

  return { columns, actions };
}

export default useWriteOffTableConfig;

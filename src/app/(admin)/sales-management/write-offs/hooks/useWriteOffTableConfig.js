import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  OPEN_ITEM_KINDS,
  WRITE_OFF_REASONS,
  WRITE_OFF_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useWriteOffTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'document_no',
        label: 'Write-off',
        width: 170,
        render: (v) => <span className="font-monospace">{v}</span>,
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
            <span className="font-monospace">{v}</span>{' '}
            <span className="text-muted fs-11">
              {OPEN_ITEM_KINDS[r?.kind] || r?.kind}
            </span>
          </>
        ),
      }),
      makeTextColumn({
        key: 'write_off_date',
        label: 'Date',
        width: 110,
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
        render: (v) => <span className="font-monospace">{money(v)}</span>,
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
        render: (v) =>
          v ? <span className="font-monospace">{v}</span> : '—',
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

  return { columns };
}

export default useWriteOffTableConfig;

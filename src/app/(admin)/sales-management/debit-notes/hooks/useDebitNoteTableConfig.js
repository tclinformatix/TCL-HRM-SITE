import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  DEBIT_NOTE_REASONS,
  NOTE_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useDebitNoteTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'note_no',
        label: 'Note',
        width: 180,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 200,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        width: 170,
        render: (v) => labelOf(DEBIT_NOTE_REASONS, v),
      }),
      makeTextColumn({
        key: 'document_date',
        label: 'Date',
        width: 110,
      }),
      defineColumn({
        key: 'invoice_no',
        label: 'Invoice',
        width: 170,
        render: (v) =>
          v ? <span className="font-monospace">{v}</span> : '—',
      }),
      defineColumn({
        key: 'grand_total',
        label: 'Total',
        width: 130,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'due_date',
        label: 'Due',
        width: 110,
        render: (v) => v || '—',
      }),
      defineColumn({
        key: 'open_amount',
        label: 'Open',
        width: 130,
        align: 'end',
        render: (v, r) =>
          r?.status === 'POSTED' ? (
            <span className="font-monospace">{money(v)}</span>
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 150,
        align: 'center',
        render: (v) => (
          <StatusBadge value={v} status_display={labelOf(NOTE_STATUSES, v)} />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useDebitNoteTableConfig;

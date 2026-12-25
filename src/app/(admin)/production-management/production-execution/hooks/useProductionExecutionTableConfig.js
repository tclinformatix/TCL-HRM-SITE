import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  ISSUE_KINDS,
  ISSUE_STATUSES,
  RECEIPT_STATUSES,
  labelOf,
  money,
} from '@/components/production/productionHelpers';

const LOG_STATUSES = [
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const orderCol = defineColumn({
  key: 'order_no',
  label: 'Order',
  width: 190,
  render: (v, r) => (
    <span className="font-monospace">
      {v} <span className="text-muted fs-11">{r.order_item}</span>
    </span>
  ),
});

const statusCol = (options) =>
  defineColumn({
    key: 'status',
    label: 'Status',
    width: 140,
    align: 'center',
    render: (v) => (
      <StatusBadge value={v} status_display={labelOf(options, v)} />
    ),
  });

export function useProductionExecutionTableConfig(view = 'issues') {
  const columns = useMemo(() => {
    if (view === 'logs') {
      return [
        defineColumn({
          key: 'log_no',
          label: 'No.',
          width: 190,
          underlineOnHover: true,
          render: (v) => <span className="font-monospace">{v}</span>,
        }),
        orderCol,
        defineColumn({
          key: 'operation_name',
          label: 'Operation',
          width: 200,
          render: (v, r) =>
            `${r.operation_sequence} · ${v} @ ${r.work_center_name}`,
        }),
        defineColumn({ key: 'log_date', label: 'Date', width: 110 }),
        defineColumn({
          key: 'labour_hours',
          label: 'Labour h',
          width: 100,
          align: 'end',
          render: (v) => Number(v),
        }),
        defineColumn({
          key: 'machine_hours',
          label: 'Machine h',
          width: 100,
          align: 'end',
          render: (v) => Number(v),
        }),
        defineColumn({
          key: 'total_amount',
          label: 'Absorbed',
          width: 120,
          align: 'end',
          render: (v) => money(v),
        }),
        statusCol(LOG_STATUSES),
      ];
    }

    if (view === 'receipts') {
      return [
        defineColumn({
          key: 'receipt_no',
          label: 'No.',
          width: 190,
          underlineOnHover: true,
          render: (v) => <span className="font-monospace">{v}</span>,
        }),
        orderCol,
        defineColumn({ key: 'receipt_date', label: 'Date', width: 110 }),
        defineColumn({ key: 'warehouse_name', label: 'Store', width: 160 }),
        defineColumn({
          key: 'qc_required',
          label: 'QC',
          width: 90,
          align: 'center',
          render: (v) => (v ? 'Required' : '—'),
        }),
        defineColumn({
          key: 'total_value',
          label: 'Value',
          width: 120,
          align: 'end',
          render: (v) => money(v),
        }),
        statusCol(RECEIPT_STATUSES),
      ];
    }

    return [
      defineColumn({
        key: 'issue_no',
        label: 'No.',
        width: 190,
        underlineOnHover: true,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      orderCol,
      defineColumn({
        key: 'kind',
        label: 'Kind',
        width: 170,
        render: (v, r) =>
          `${labelOf(ISSUE_KINDS, v)}${r.receipt_no ? ' (backflush)' : ''}`,
      }),
      defineColumn({ key: 'issue_date', label: 'Date', width: 110 }),
      defineColumn({
        key: 'total_value',
        label: 'Value',
        width: 120,
        align: 'end',
        render: (v) => money(v),
      }),
      defineColumn({
        key: 'voucher',
        label: 'Voucher',
        width: 150,
        render: (v) => v?.doc_no || '—',
      }),
      statusCol(ISSUE_STATUSES),
    ];
  }, [view]);

  return { columns };
}

export default useProductionExecutionTableConfig;

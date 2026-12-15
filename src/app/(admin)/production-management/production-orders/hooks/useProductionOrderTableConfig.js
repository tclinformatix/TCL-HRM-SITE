import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  ORDER_SOURCES,
  ORDER_STATUSES,
  labelOf,
  money,
} from '@/components/production/productionHelpers';

export function useProductionOrderTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'order_no',
        label: 'Order No.',
        width: 190,
        underlineOnHover: true,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'item_name',
        label: 'Makes',
        width: 210,
        render: (v, r) => (
          <span>
            {v} <span className="text-muted fs-11">{r.item_sku}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Quantity',
        width: 130,
        align: 'end',
        render: (v, r) => `${Number(v)} ${r.uom_symbol}`,
      }),
      defineColumn({
        key: 'received_quantity',
        label: 'Received',
        width: 110,
        align: 'end',
        render: (v) => Number(v),
      }),
      defineColumn({
        key: 'bom_code',
        label: 'BOM',
        width: 150,
        render: (v, r) => (
          <span className="font-monospace">
            {v} <span className="text-muted">v{r.bom_version}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'source',
        label: 'Source',
        width: 160,
        render: (v, r) => r.sales_order_no || labelOf(ORDER_SOURCES, v),
      }),
      defineColumn({
        key: 'planned_start',
        label: 'Planned Start',
        width: 120,
      }),
      defineColumn({
        key: 'std_unit_cost',
        label: 'Std Unit Cost',
        width: 130,
        align: 'end',
        render: (v, r) =>
          ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(
            r.status
          )
            ? '—'
            : money(v),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
        render: (v) => (
          <StatusBadge value={v} status_display={labelOf(ORDER_STATUSES, v)} />
        ),
      }),
    ],
    []
  );

  return { columns };
}

const fmtIssueQty = (v) => Number(v || 0).toFixed(3);

export function useIssueMaterialsLinesTableConfig({ isReturn = false } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Component',
        minWidth: 200,
        render: ({ row }) => (
          <div>
            <span className="fw-semibold">{row.item_name}</span>{' '}
            <span className="text-muted fs-11">{row.item_sku}</span>
            {row.issue_method === 'BACKFLUSH' && (
              <div className="text-muted fs-11">
                Backflushed on receipt — issue here only to get ahead of it.
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'required_quantity',
        name: 'required_quantity',
        label: 'Required',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 105,
        compute: (row) => `${fmtIssueQty(row.required_quantity)} ${row.uom_symbol}`,
      },
      {
        key: 'issued_quantity',
        name: 'issued_quantity',
        label: 'Issued',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 90,
        compute: (row) => fmtIssueQty(row.issued_quantity),
      },
      {
        key: 'available_qty',
        name: 'available_qty',
        label: isReturn ? 'Can Return' : 'Outstanding',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 105,
        compute: (row) => fmtIssueQty(row.available_qty),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 140,
        step: '0.001',
      },
    ],
    [isReturn]
  );

  return { columns };
}

export default useProductionOrderTableConfig;

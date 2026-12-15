'use client';

import { useMemo } from 'react';
import { defineColumn, makeTextColumn } from '@/core';
import GrnLineCostBreakdown from '../components/GrnLineCostBreakdown';

const THIRD_PARTY_HINT =
  "Third-party only (a transporter or labour not on the supplier's invoice). Freight the supplier charges belongs on the PO as an adjustment.";

const formatQty = (value) =>
  value != null
    ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '0.000';

export function useGrnLineItemsTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'line_no',
        label: 'Line',
        align: 'center',
        underlineOnHover: true,
        width: 55,
        render: (value) => <span className="font-monospace text-muted">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'po_line_item',
        label: 'PO Line',
        width: 85,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '75px' }}>
            <span className="font-monospace text-dark d-block">{value || '—'}</span>
            <small className="text-muted fs-11">Line #{record?.po_line_no || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'item_name',
        label: 'Item Description',
        width: 210,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="fw-semibold text-dark d-block">{value || '—'}</span>
            <span className="fs-11 text-muted d-block">
              Cat: {record?.item_category || '—'} | SKU:{' '}
              <span className="font-monospace text-secondary fw-semibold">
                {record?.item_sku || '—'}
              </span>
            </span>
          </div>
        ),
      }),
      makeTextColumn({
        key: 'order_unit',
        label: 'UoM',
        align: 'center',
        tone: 'muted',
        size: '12',
        width: 60,
      }),
      defineColumn({
        key: 'unit_price',
        label: 'Unit Price',
        align: 'right',
        width: 90,
        render: (value) => <span className="font-monospace text-muted">{formatQty(value)}</span>,
      }),
      defineColumn({
        key: 'po_ordered_quantity',
        label: 'Ordered',
        align: 'right',
        width: 85,
        render: (value) => <span className="font-monospace text-muted">{formatQty(value)}</span>,
      }),
      defineColumn({
        key: 'po_received_quantity',
        label: 'Prev Recv',
        align: 'right',
        width: 85,
        render: (value) => <span className="font-monospace text-muted">{formatQty(value)}</span>,
      }),
      defineColumn({
        key: 'challan_quantity',
        label: 'Challan Qty',
        align: 'right',
        width: 95,
        render: (value, record) => {
          if (value == null) return <span className="text-muted">—</span>;
          const short =
            record?.received_quantity != null && Number(value) > Number(record.received_quantity);
          return (
            <span
              className={`font-monospace ${short ? 'text-danger fw-semibold' : 'text-muted'}`}
              title={short ? 'Received less than the challan says' : undefined}
            >
              {formatQty(value)}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'received_quantity',
        label: 'Received',
        align: 'right',
        width: 90,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark">{formatQty(value)}</span>
        ),
      }),
      defineColumn({
        key: 'accepted_quantity',
        label: 'QC (Acc/Rej)',
        align: 'center',
        width: 105,
        render: (_, record) => (
          <div className="font-monospace d-flex justify-content-center gap-1 fs-12">
            <span className="text-success fw-semibold" title="Accepted">
              {record?.accepted_quantity != null
                ? Number(record.accepted_quantity).toFixed(3)
                : '0.000'}
            </span>
            <span className="text-muted">/</span>
            <span className="text-danger fw-semibold" title="Rejected">
              {record?.rejected_quantity != null
                ? Number(record.rejected_quantity).toFixed(3)
                : '0.000'}
            </span>
          </div>
        ),
      }),
      defineColumn({
        key: 'transport_cost',
        label: <span title={THIRD_PARTY_HINT}>Transport</span>,
        align: 'right',
        width: 90,
        render: (value) => <span className="font-monospace text-muted">{formatQty(value)}</span>,
      }),
      defineColumn({
        key: 'load_unload_cost',
        label: <span title={THIRD_PARTY_HINT}>Load/Unload</span>,
        align: 'right',
        width: 95,
        render: (value) => <span className="font-monospace text-muted">{formatQty(value)}</span>,
      }),
      defineColumn({
        key: 'stock_unit_cost',
        label: (
          <span title="Per unit, as valued in stock: PO price less discount, ± PO adjustments in item cost, + third-party costs">
            Stock Unit Cost
          </span>
        ),
        align: 'right',
        width: 110,
        render: (_, record) => (
          <GrnLineCostBreakdown
            breakdown={record?.cost_breakdown}
            quantity={record?.received_quantity}
          />
        ),
      }),
      defineColumn({
        key: 'remarks',
        label: 'Remarks',
        width: 110,
        render: (value) => (
          <div
            className="text-wrap text-muted fs-12 text-truncate"
            style={{ whiteSpace: 'normal', minWidth: '90px', maxWidth: '140px' }}
            title={value || ''}
          >
            {value || '—'}
          </div>
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useGrnLineItemsTableConfig;

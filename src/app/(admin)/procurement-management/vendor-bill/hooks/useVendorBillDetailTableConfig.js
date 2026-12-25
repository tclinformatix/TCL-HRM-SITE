import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, mulMoney } from '@/core';
import { fmt, MATCH_COLORS } from '../utils/helper';

const num = (v) => Number(v || 0);
const differs = (a, b) => Math.abs(num(a) - num(b)) > 0.0005;

export const DeductionAmount = ({ value, title }) =>
  num(value) === 0 ? (
    <span className="font-monospace text-muted">—</span>
  ) : (
    <span className="font-monospace text-danger" title={title}>
      − {fmt(value)}
    </span>
  );

export const LINE_IDENTITY_COLUMNS = [
  defineColumn({
    key: 'line_no',
    label: '#',
    width: 60,
    render: (value) => <span className="font-monospace text-muted">{value ?? '—'}</span>,
  }),
  defineColumn({
    key: 'item_name',
    label: 'Item',
    width: 220,
    whiteSpace: 'normal',
    render: (value, row) => (
      <span className="text-dark fw-medium">{value || row.item || '—'}</span>
    ),
  }),
  defineColumn({
    key: 'grn_no',
    label: 'GRN',
    width: 140,
    render: (value) => <span className="font-monospace text-muted">{value || '—'}</span>,
  }),
  defineColumn({
    key: 'charge_type',
    label: 'Charge',
    width: 130,
    render: (value, row) => row.charge_type_display || value || '—',
  }),
  defineColumn({
    key: 'billed_quantity',
    label: 'Billed Qty',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  }),
  defineColumn({
    key: 'invoice_unit_price',
    label: 'Inv. Price',
    align: 'end',
    width: 120,
    render: (value, row) => (
      <span
        className={`font-monospace ${
          differs(value, row.po_unit_price) && row.charge_type === 'GOODS'
            ? 'fw-semibold text-warning-emphasis'
            : ''
        }`}
        title={row.charge_type === 'GOODS' ? `PO price: ${fmt(row.po_unit_price)}` : undefined}
      >
        {fmt(value)}
      </span>
    ),
  }),
];

export const buildVendorBillLineItemColumns = (adjustments = []) => [
  ...LINE_IDENTITY_COLUMNS,
  defineColumn({
    key: 'gross',
    label: 'Gross',
    align: 'end',
    width: 120,
    render: (_, row) => (
      <span className="font-monospace">
        {fmt(mulMoney(row.billed_quantity || 0, row.invoice_unit_price || 0, 3))}
      </span>
    ),
  }),
  defineColumn({
    key: 'discount_amount',
    label: 'Discount',
    align: 'end',
    width: 120,
    render: (value, row) => {
      const expected = row.expected_discount_amount;
      const off = expected != null && differs(value, expected);
      return (
        <span className={off ? 'fw-semibold text-warning-emphasis' : ''}>
          <DeductionAmount
            value={value}
            title={
              off ? `PO share: ${fmt(expected)} — the difference posts as price variance` : undefined
            }
          />
        </span>
      );
    },
  }),
  ...adjustments.map((adj) => {
    const isDeduct = adj.direction === 'DEDUCT';
    return defineColumn({
      key: `adj_${adj.id}`,
      label: `${isDeduct ? '−' : '+'} ${adj.name}`,
      align: 'end',
      width: 130,
      render: (_, row) => {
        const share = row.adjustment_shares?.[String(adj.id)];
        if (share == null) return <span className="text-muted">—</span>;
        return isDeduct ? (
          <DeductionAmount value={share} />
        ) : (
          <span className="font-monospace text-success">
            {num(share) === 0 ? '—' : `+ ${fmt(share)}`}
          </span>
        );
      },
    });
  }),
  defineColumn({
    key: 'vat_amount',
    label: '+ VAT',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  }),
  defineColumn({
    key: 'ait_amount',
    label: '− AIT',
    align: 'end',
    width: 110,
    render: (value) => (
      <DeductionAmount value={value} title="Withheld from the supplier payment" />
    ),
  }),
  defineColumn({
    key: 'net_amount',
    label: 'Net Payable',
    align: 'end',
    width: 140,
    render: (value, row) => (
      <span
        className="font-monospace fw-semibold"
        title="Gross − discount ± charges/deductions + VAT − AIT"
      >
        {fmt(value ?? row.line_total)}
      </span>
    ),
  }),
  defineColumn({
    key: 'line_match_status',
    label: 'Match',
    align: 'center',
    width: 120,
    render: (value, row) => (
      <Badge bg={MATCH_COLORS[value] || 'secondary'}>
        {row.match_status_display || value || '—'}
      </Badge>
    ),
  }),
];

export const ADJUSTMENT_COLUMNS = [
  defineColumn({
    key: 'name',
    label: 'PO Adjustment',
    width: 220,
    render: (value, row) => (
      <span>
        <span
          className={`font-monospace fw-bold me-1 ${
            row.direction === 'DEDUCT' ? 'text-danger' : 'text-success'
          }`}
        >
          {row.direction === 'DEDUCT' ? '−' : '+'}
        </span>
        {value}
      </span>
    ),
  }),
  defineColumn({
    key: 'in_item_cost',
    label: 'Accounting',
    width: 230,
    render: (value) => (
      <span className="small text-muted">
        {value ? 'In item cost — clears GR-IR' : 'Not in item cost — PO charges account'}
      </span>
    ),
  }),
  defineColumn({
    key: 'expected_amount',
    label: 'Per PO',
    align: 'end',
    width: 120,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  }),
  defineColumn({
    key: 'amount',
    label: 'Invoiced',
    align: 'end',
    width: 140,
    render: (value, row) => (
      <span
        className={`font-monospace ${
          row.amount_overridden ? 'fw-semibold text-warning-emphasis' : ''
        }`}
        title={
          row.amount_overridden
            ? 'Differs from the PO share — the difference posts as price variance'
            : undefined
        }
      >
        {fmt(value)}
      </span>
    ),
  }),
];

export const TAX_COLUMNS = [
  defineColumn({
    key: 'tax_type',
    label: 'Tax',
    width: 180,
    render: (value, row) => `${value || '—'}${row.is_withholding ? ' (withheld)' : ''}`,
  }),
  defineColumn({
    key: 'tax_code',
    label: 'Code',
    width: 140,
    render: (value) => <span className="font-monospace">{value || '—'}</span>,
  }),
  defineColumn({
    key: 'rate',
    label: 'Rate %',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{value ?? '—'}</span>,
  }),
  defineColumn({
    key: 'base',
    label: 'Base',
    align: 'end',
    width: 140,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  }),
  defineColumn({
    key: 'amount',
    label: 'Amount',
    align: 'end',
    width: 140,
    render: (value) => <span className="font-monospace fw-semibold">{fmt(value)}</span>,
  }),
];

export function useVendorBillDetailTableConfig(adjustments = []) {
  const lineItemColumns = useMemo(
    () => buildVendorBillLineItemColumns(adjustments),
    [adjustments]
  );

  return {
    lineItemColumns,
    adjustmentColumns: ADJUSTMENT_COLUMNS,
    taxColumns: TAX_COLUMNS,
  };
}

export default useVendorBillDetailTableConfig;

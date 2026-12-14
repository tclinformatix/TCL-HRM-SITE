'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Col } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDocumentLinesSection,
  DetailsCard,
  DetailsField,
  SmartTableSection,
  VoucherLink,
  mulMoney,
  roundMoney,
  subMoney,
  sumMoney,
} from '@/core';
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

export function renderVendorBillPoLink(bill) {
  if (!bill?.purchase_order) {
    return (
      <span className="text-dark fs-13 fw-semibold font-monospace">
        {bill?.po_no || '—'}
      </span>
    );
  }
  return (
    <Link
      href={`/procurement-management/purchase-order/${bill.purchase_order}${
        bill.company ? `?company_id=${bill.company}` : ''
      }`}
      className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
      target="_blank"
      rel="noopener noreferrer"
    >
      {bill.po_no || 'View purchase order'}
    </Link>
  );
}

export function renderVendorBillVoucher(bill) {
  if (!bill?.journal_entry) {
    return (
      <span className="text-dark fs-13 fw-semibold">
        — (raised when the bill is approved)
      </span>
    );
  }
  return (
    <VoucherLink
      entryId={bill.journal_entry}
      docNo={bill.journal_doc_no}
      status={bill.journal_entry_status}
      company={bill.company}
    />
  );
}

export function renderMatchStatusBadge(bill) {
  const status = bill?.match_status;
  if (!status) return <span className="text-muted">—</span>;
  return (
    <Badge bg={MATCH_COLORS[status] || 'secondary'}>
      {bill?.match_status_display || status}
    </Badge>
  );
}

const LINE_IDENTITY_COLUMNS = [
  {
    key: 'line_no',
    label: '#',
    width: 60,
    render: (value) => (
      <span className="font-monospace text-muted">{value ?? '—'}</span>
    ),
  },
  {
    key: 'item_name',
    label: 'Item',
    width: 220,
    whiteSpace: 'normal',
    render: (value, row) => (
      <span className="text-dark fw-medium">{value || row.item || '—'}</span>
    ),
  },
  {
    key: 'grn_no',
    label: 'GRN',
    width: 140,
    render: (value) => (
      <span className="font-monospace text-muted">{value || '—'}</span>
    ),
  },
  {
    key: 'charge_type',
    label: 'Charge',
    width: 130,
    render: (value, row) => row.charge_type_display || value || '—',
  },
  {
    key: 'billed_quantity',
    label: 'Billed Qty',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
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
        title={
          row.charge_type === 'GOODS'
            ? `PO price: ${fmt(row.po_unit_price)}`
            : undefined
        }
      >
        {fmt(value)}
      </span>
    ),
  },
];

const buildLineItemColumns = (adjustments = []) => [
  ...LINE_IDENTITY_COLUMNS,
  {
    key: 'gross',
    label: 'Gross',
    align: 'end',
    width: 120,
    render: (_, row) => (
      <span className="font-monospace">
        {fmt(mulMoney(row.billed_quantity || 0, row.invoice_unit_price || 0, 3))}
      </span>
    ),
  },
  {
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
              off
                ? `PO share: ${fmt(expected)} — the difference posts as price variance`
                : undefined
            }
          />
        </span>
      );
    },
  },
  ...adjustments.map((adj) => {
    const isDeduct = adj.direction === 'DEDUCT';
    return {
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
    };
  }),
  {
    key: 'vat_amount',
    label: '+ VAT',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'ait_amount',
    label: '− AIT',
    align: 'end',
    width: 110,
    render: (value) => (
      <DeductionAmount
        value={value}
        title="Withheld from the supplier payment"
      />
    ),
  },
  {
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
  },
  {
    key: 'line_match_status',
    label: 'Match',
    align: 'center',
    width: 120,
    render: (value, row) => (
      <Badge bg={MATCH_COLORS[value] || 'secondary'}>
        {row.match_status_display || value || '—'}
      </Badge>
    ),
  },
];

const ADJUSTMENT_COLUMNS = [
  {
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
  },
  {
    key: 'in_item_cost',
    label: 'Accounting',
    width: 230,
    render: (value) => (
      <span className="small text-muted">
        {value
          ? 'In item cost — clears GR-IR'
          : 'Not in item cost — PO charges account'}
      </span>
    ),
  },
  {
    key: 'expected_amount',
    label: 'Per PO',
    align: 'end',
    width: 120,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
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
  },
];

const TAX_COLUMNS = [
  {
    key: 'tax_type',
    label: 'Tax',
    width: 180,
    render: (value, row) =>
      `${value || '—'}${row.is_withholding ? ' (withheld)' : ''}`,
  },
  {
    key: 'tax_code',
    label: 'Code',
    width: 140,
    render: (value) => <span className="font-monospace">{value || '—'}</span>,
  },
  {
    key: 'rate',
    label: 'Rate %',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{value ?? '—'}</span>,
  },
  {
    key: 'base',
    label: 'Base',
    align: 'end',
    width: 140,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'amount',
    label: 'Amount',
    align: 'end',
    width: 140,
    render: (value) => (
      <span className="font-monospace fw-semibold">{fmt(value)}</span>
    ),
  },
];

export function BillThreeWayMatchCard({ match }) {
  if (!match) return null;
  const matchSummary = match?.summary || {};
  return (
    <Col xs={12}>
      <DetailsCard
        title="Three-way Match Result"
        className="border-info"
        titleTrailing={
          <div className="d-flex align-items-center gap-2">
            <Badge bg={MATCH_COLORS[match.match_status] || 'secondary'}>
              {match.match_status || '—'}
            </Badge>
            {match.tolerance_percentage != null && (
              <span className="small text-muted">
                Tolerance {match.tolerance_percentage}%
              </span>
            )}
          </div>
        }
      >
        <DetailsField
          label="PO Value"
          value={fmt(matchSummary.po_value)}
          fontMonospace
        />
        <DetailsField
          label="Received Value"
          value={fmt(matchSummary.received_value)}
          fontMonospace
        />
        <DetailsField
          label="Invoice Value"
          value={fmt(matchSummary.invoice_value)}
          fontMonospace
        />
        <DetailsField
          label="Price Variance (total)"
          value={fmt(matchSummary.price_variance_amount)}
          fontMonospace
        />

        {matchSummary.variance_breakdown && (
          <Col xs={12}>
            <div className="border rounded p-2 bg-light-subtle">
              <div className="small fw-semibold text-dark mb-1">
                Where the variance comes from{' '}
                <span className="text-muted fw-normal">
                  (+ unfavourable / − favourable)
                </span>
              </div>
              <div className="d-flex flex-wrap gap-3 small">
                {[
                  [
                    'Unit price',
                    matchSummary.variance_breakdown.unit_price,
                    'Invoice price vs PO price × billed quantity',
                  ],
                  [
                    'Discount',
                    matchSummary.variance_breakdown.discount,
                    'Discount on the invoice vs the PO share',
                  ],
                  [
                    'Charges / deductions',
                    matchSummary.variance_breakdown.adjustments,
                    'Item-cost PO adjustments invoiced differently from their PO share',
                  ],
                  [
                    'Unplanned charges',
                    matchSummary.variance_breakdown.other_charges,
                    'Charges not on the PO',
                  ],
                  [
                    'FX & rounding (base)',
                    matchSummary.variance_breakdown.fx_and_rounding_base,
                    'Receipt vs bill exchange rate and unit-cost rounding',
                  ],
                ].map(([label, value, hint]) => (
                  <span key={label} title={hint}>
                    <span className="text-muted">{label}: </span>
                    <span
                      className={`font-monospace ${
                        differs(value, 0)
                          ? 'fw-semibold text-warning-emphasis'
                          : ''
                      }`}
                    >
                      {fmt(value)}
                    </span>
                  </span>
                ))}
                <span title="Purchase price variance the vendor bill voucher will post, in base currency">
                  <span className="text-muted">PPV to post (base): </span>
                  <span className="font-monospace fw-semibold">
                    {fmt(matchSummary.variance_breakdown.ppv_base)}
                  </span>
                </span>
              </div>
            </div>
          </Col>
        )}

        {matchSummary.po_expected_payable != null && (
          <>
            <DetailsField
              label="Payable per PO Terms"
              value={fmt(matchSummary.po_expected_payable)}
              fontMonospace
            />
            <DetailsField label="Invoice vs PO Terms" fontMonospace>
              <span
                className={`font-monospace fw-semibold fs-13 ${
                  Math.abs(Number(matchSummary.difference_from_po || 0)) >
                  0.0005
                    ? 'text-warning-emphasis'
                    : 'text-success'
                }`}
                title="Total payable on this bill minus what the PO's prices, discounts, adjustments and taxes give for the billed quantity"
              >
                {fmt(matchSummary.difference_from_po)}
              </span>
            </DetailsField>
          </>
        )}

        <Col xs={12}>
          <div className="d-flex gap-2 flex-wrap">
            <Badge bg="success">
              Matched: {matchSummary.matched_lines ?? 0}
            </Badge>
            <Badge bg="warning" className="text-dark">
              Variance: {matchSummary.variance_lines ?? 0}
            </Badge>
            <Badge bg="danger">
              Exception: {matchSummary.exception_lines ?? 0}
            </Badge>
            <Badge bg="light" className="text-dark">
              Total lines: {matchSummary.total_lines ?? 0}
            </Badge>
          </div>
        </Col>
      </DetailsCard>
    </Col>
  );
}

export function BillLinesAndTaxesSection({ bill }) {
  if (!bill) return null;
  const lineItems = bill.line_items || [];
  const billAdjustments = bill.adjustments || [];
  const lineItemColumns = buildLineItemColumns(billAdjustments);
  const sumOf = (pick) => sumMoney(lineItems, 3, (row) => pick(row) || 0);
  const unplanned = roundMoney(bill.other_charges || 0, 3);
  const company = bill.company || 'vendor-bill';

  const grossTotal = sumOf((r) =>
    mulMoney(r.billed_quantity || 0, r.invoice_unit_price || 0, 3)
  );
  const discountTotal = sumOf((r) => r.discount_amount);
  const vatTotal = sumOf((r) => r.vat_amount);
  const aitTotal = sumOf((r) => r.ait_amount);

  const lineFooterCells = lineItems.length
    ? [
        {
          content: <span className="fw-semibold">Totals</span>,
          colSpan: LINE_IDENTITY_COLUMNS.length,
          align: 'end',
        },
        {
          content: (
            <span className="fw-semibold font-monospace">{fmt(grossTotal)}</span>
          ),
          align: 'end',
        },
        {
          content: (
            <span className="fw-semibold">
              <DeductionAmount value={discountTotal} />
            </span>
          ),
          align: 'end',
        },
        ...billAdjustments.map((adj) => ({
          content: (
            <span className="fw-semibold">
              {adj.direction === 'DEDUCT' ? (
                <DeductionAmount value={adj.amount} />
              ) : (
                <span className="font-monospace text-success">
                  + {fmt(adj.amount)}
                </span>
              )}
            </span>
          ),
          align: 'end',
        })),
        {
          content: (
            <span className="fw-semibold font-monospace">{fmt(vatTotal)}</span>
          ),
          align: 'end',
        },
        {
          content: (
            <span className="fw-semibold">
              <DeductionAmount value={aitTotal} />
            </span>
          ),
          align: 'end',
        },
        {
          content: (
            <span className="fw-semibold font-monospace">
              {fmt(sumOf((r) => r.net_amount ?? r.line_total))}
            </span>
          ),
          align: 'end',
        },
        {
          content: unplanned ? (
            <span
              className="small text-muted"
              title="Unplanned charges are not on any line; they post to price variance"
            >
              {unplanned > 0 ? '+' : '−'} {fmt(Math.abs(unplanned))} unplanned ={' '}
              {fmt(bill.total_payable)}
            </span>
          ) : null,
          align: 'center',
        },
      ]
    : null;

  const taxSummary = bill.tax_summary;
  const taxLines = taxSummary?.lines || [];

  return (
    <>
      <Col xs={12}>
        <AccountingTraceCard
          companyId={bill.company || ''}
          vouchers={
            bill.journal_entry || bill.journal_doc_no
              ? [
                  {
                    label: 'Vendor Bill Voucher',
                    entryId: bill.journal_entry,
                    docNo: bill.journal_doc_no,
                    status: bill.journal_entry_status,
                  },
                ]
              : []
          }
          hideWhenEmpty={true}
        />
      </Col>

      <Col xs={12}>
        <CrudDocumentLinesSection
          mode="modal"
          title="Line Items"
          titleIcon="solar:list-check-broken"
          lines={lineItems}
          columns={lineItemColumns}
          readOnly={true}
          showSerial={false}
          emptyText="No line items."
          footerCells={lineFooterCells}
          totals={
            lineItems.length > 0
              ? {
                  subtotal: roundMoney(bill.gross_amount ?? grossTotal, 2),
                  discountTotal: roundMoney(bill.discount_amount ?? discountTotal, 2),
                  netTotal: subMoney(
                    bill.gross_amount ?? grossTotal,
                    bill.discount_amount ?? discountTotal,
                    2
                  ),
                  taxTotal: roundMoney(bill.vat_amount ?? vatTotal, 2),
                  aitTotal: roundMoney(bill.ait_amount ?? aitTotal, 2),
                  otherCharges: roundMoney(bill.other_charges || 0, 2),
                  grandTotal: roundMoney(bill.total_payable || 0, 2),
                }
              : null
          }
          totalsProps={{
            decimals: 2,
            deductAit: true,
            subtotalLabel: 'Gross Amount',
            discountLabel: 'Discount',
            netLabel: 'Net Amount',
            taxLabel: 'VAT',
            aitLabel: 'AIT (Withheld)',
            otherChargesLabel: 'Unplanned Charges (PPV)',
            totalLabel: 'Total Payable',
          }}
          guideId="vendor-bill/detail.lines"
        />
      </Col>

      {billAdjustments.length > 0 && (
        <Col xs={12}>
          <SmartTableSection
            data={billAdjustments}
            columns={ADJUSTMENT_COLUMNS}
            actions={[]}
            company={company}
            label="PO Charges & Deductions"
            titleIcon="solar:tuning-2-broken"
            recordCount={billAdjustments.length}
            showSerial={false}
            bordered
            emptyText="No PO adjustments."
          />
        </Col>
      )}

      {taxLines.length > 0 && (
        <Col xs={12}>
          <SmartTableSection
            data={taxLines}
            columns={TAX_COLUMNS}
            actions={[]}
            company={company}
            label="Tax Breakdown"
            titleIcon="solar:bill-list-broken"
            recordCount={taxLines.length}
            showSerial={false}
            bordered
            emptyText="No tax breakdown."
            footerCells={[
              {
                content: (
                  <span className="fw-semibold">VAT Added / AIT Withheld</span>
                ),
                colSpan: 4,
                align: 'end',
              },
              {
                content: (
                  <span className="fw-semibold font-monospace">
                    {fmt(taxSummary.total_tax_added)} /{' '}
                    {fmt(taxSummary.total_tax_withheld)}
                  </span>
                ),
                align: 'end',
              },
            ]}
          />
        </Col>
      )}
    </>
  );
}

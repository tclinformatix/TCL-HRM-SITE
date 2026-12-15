import { useMemo } from 'react';
import {
  defineColumn,
  formatNumber,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';

export const usePurchaseOrderTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'po_no',
        label: 'PO No',
        underlineOnHover: true,
        copyable: true,
        whiteSpace: 'normal',
        width: 190,
        render: (value) => (
          <span className="po-no-link text-secondary cursor-pointer font-monospace fs-14 text-wrap d-inline-block">
            {value ?? '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'requisition_no',
        label: 'Requisition No',
        whiteSpace: 'normal',
        width: 140,
        copyable: true,
        render: (value, row) => {
          const v = row.requisition_no || value || '—';
          return (
            <span className="font-monospace fs-14 text-wrap d-inline-block">
              {v}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'source_rfq',
        label: 'Source RFQ',
        whiteSpace: 'normal',
        width: 150,
        copyable: true,
        render: (value, row) => {
          const v = row.source_rfq_no || value || '—';
          return (
            <span className="font-monospace fs-14 text-wrap d-inline-block">
              {v}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'supplier_name',
        label: 'Supplier / Shops',
        whiteSpace: 'normal',
        width: 160,
        render: (value, row) => {
          const isEmployeeSettled = row.settlement_mode === 'EMPLOYEE';
          return (
            <div className="d-flex flex-column text-wrap">
              <span className="text-dark fw-medium fs-13">
                {value || '—'}
              </span>
              {isEmployeeSettled ? (
                <small className="text-muted fs-11">
                  Paid by {row.settlement_employee_name || 'an employee'}
                </small>
              ) : (
                row.supplier_code && (
                  <small className="text-muted font-monospace fs-11">
                    {row.supplier_code}
                  </small>
                )
              )}
            </div>
          );
        },
      }),
      makeBadgeColumn({
        key: 'line_items_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.line_items_count ?? 0,
      }),
      defineColumn({
        key: 'grand_total',
        label: 'Grand Total',
        align: 'end',
        width: 130,
        render: (value, row) => {
          const grand = value ? formatNumber(value) : '0.000';
          const curr = row.purchase_currency_code || 'BDT';
          return (
            <span className="fw-bold text-dark font-monospace">
              {grand} {curr}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'subtotal',
        label: 'Sub Total',
        align: 'end',
        width: 130,
        render: (value, row) => {
          const sub = value ? formatNumber(value) : '0.000';
          const curr = row.purchase_currency_code || 'BDT';
          return (
            <span className="text-dark font-monospace">
              {sub} {curr}
            </span>
          );
        },
      }),
      makeDateColumn({
        key: 'expected_delivery_date',
        label: 'Expected Delivery',
        align: 'center',
        width: 110,
        tone: 'emphasis',
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 110,
      }),
    ],
    []
  );

  return { columns };
};

export default usePurchaseOrderTableConfig;

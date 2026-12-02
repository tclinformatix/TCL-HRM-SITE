import React, { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeCurrencyColumn,
  makeEntityLinkColumn,
  makeStatusColumn,
} from '@/core';

export const formatMoney = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Short column names for a dense table; hovering shows the full name the header's own
// summary cards use, so the two pages read as the same four numbers.
const MoneyHeader = ({ label, title }) => (
  <span
    title={title}
    style={{ textDecoration: 'underline dotted', textUnderlineOffset: 3 }}
  >
    {label}
  </span>
);

/**
 * Pure builder function for table columns.
 * Can be tested directly without React hook context.
 */
export function buildMessFoodingManagementTableConfig({ basePath } = {}) {
  const columns = [
    makeEntityLinkColumn({
      key: 'mess_fooding_location',
      label: 'Location',
      basePath,
      getId: (row) => row?.id || row?.pk,
      getLabel: (row, val) => val || row?.location_name || 'Location',
      getSubText: (row) => row?.mess_fooding_company || row?.company_name,
    }),
    defineColumn({
      key: 'pay_period_name',
      label: 'Pay Period',
      render: (val) => <span className="fw-medium text-body-emphasis">{val || '—'}</span>,
    }),
    makeStatusColumn({
      align: 'start',
    }),
    makeCurrencyColumn({
      key: 'total_disbursed',
      label: <MoneyHeader label="Disbursed" title="Total Disbursed" />,
      getValue: (_, val) => val ?? 0,
    }),
    makeCurrencyColumn({
      key: 'total_collectable',
      label: (
        <MoneyHeader
          label="Payroll Due"
          title="Total Collectable From Payroll Deduction"
        />
      ),
      getValue: (_, val) => val ?? 0,
    }),
    defineColumn({
      key: 'total_collected',
      label: (
        <MoneyHeader
          label="Payroll Collected"
          title="Actually Collected By Payroll"
        />
      ),
      align: 'end',
      render: (val, row) => {
        const vouchers = row?.payroll_collections || [];
        if (!vouchers.length && Number(val || 0) === 0) {
          return <span className="text-muted">—</span>;
        }

        const unposted = vouchers.filter((c) => c.voucher_status !== 'POSTED').length;
        const short = Number(val || 0) < Number(row?.total_collectable || 0);
        return (
          <div>
            <span className={`fw-semibold font-monospace ${short ? 'text-warning' : 'text-body-emphasis'}`}>
              {formatCurrency(val ?? 0)}
            </span>
            {vouchers.length > 0 && (
              <small className={`d-block ${unposted ? 'text-warning' : 'text-success'}`}>
                {unposted
                  ? `${unposted} of ${vouchers.length} voucher(s) not posted`
                  : `${vouchers.length} voucher(s) posted`}
              </small>
            )}
          </div>
        );
      },
    }),
    makeCurrencyColumn({
      key: 'net_balance',
      label: (
        <MoneyHeader
          label="Net Balance"
          title="Net Balance = Disbursed − Payroll Due"
        />
      ),
      tone: 'primary',
      getValue: (_, val) => val ?? 0,
    }),
  ];

  return { columns };
}

/**
 * Standard table configuration hook for Mess Fooding Management list view.
 * Strictly returns only { columns }.
 */
export function useMessFoodingManagementTableConfig({ basePath } = {}) {
  return useMemo(() => buildMessFoodingManagementTableConfig({ basePath }), [basePath]);
}

export const useMessFoodingHeaderTableConfig = useMessFoodingManagementTableConfig;
export default useMessFoodingManagementTableConfig;

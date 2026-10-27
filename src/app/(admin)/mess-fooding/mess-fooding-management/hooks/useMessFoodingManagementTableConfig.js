import { useMemo } from 'react';
import { StatusBadge, TableLink, formatCurrency } from '@/core';

/**
 * Pure builder function for table columns.
 * Can be tested directly without React hook context.
 */
export function buildMessFoodingManagementTableConfig({ basePath } = {}) {
  const columns = [
    {
      key: 'mess_fooding_location',
      label: 'Location',
      render: (val, row) => (
        <TableLink basePath={basePath} id={row?.id || row?.pk} subText={row?.company_name}>
          {val || row?.location_name || 'Location'}
        </TableLink>
      ),
    },
    {
      key: 'pay_period_name',
      label: 'Pay Period',
      render: (val) => <span className="fw-medium text-body">{val}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge value={val} />,
    },
    {
      key: 'payroll_collections',
      label: 'Collected by Payroll',
      render: (collections) => {
        const rows = collections || [];
        if (!rows.length) return <span className="text-muted">৳0.00</span>;

        const total = rows.reduce((sum, c) => sum + Number(c.amount || 0), 0);
        const unposted = rows.filter((c) => c.voucher_status !== 'POSTED').length;
        return (
          <div>
            <div className="fw-semibold text-body">
              {formatCurrency(total)}
            </div>
            <small className={unposted ? 'text-warning' : 'text-success'}>
              {unposted
                ? `${unposted} of ${rows.length} voucher(s) not posted`
                : `${rows.length} voucher(s) posted`}
            </small>
          </div>
        );
      },
    },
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

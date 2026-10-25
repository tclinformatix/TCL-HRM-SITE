import { useMemo } from 'react';
import { TableLink, StatusBadge, formatDateText, formatCurrency } from '@/core';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

export const useEmployeeInvestmentRequestTableConfig = ({ basePath = MY_INVESTMENT_CONFIG.basePath } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'investment_type',
        label: 'Investment Type',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (val, row) => (
          <TableLink
            basePath={basePath}
            id={row?.id}
            variant="dark"
            className="fs-13"
            subText={
              row?.fiscal_year ? (
                <span className="font-monospace">
                  Fiscal Year: {row.fiscal_year}
                </span>
              ) : null
            }
          >
            {row?.investment_type_display || val}
          </TableLink>
        ),
      },
      {
        key: 'investment_amount',
        label: 'Investment Amount',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val) => (
          <span className="fw-semibold text-dark fs-13 font-monospace">
            {formatCurrency(val)}
          </span>
        ),
      },
      {
        key: 'investment_date',
        label: 'Investment Date',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {formatDateText(val)}
          </span>
        ),
      },
      {
        key: 'maturity_date',
        label: 'Maturity Date',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {formatDateText(val)}
          </span>
        ),
      },
      {
        key: 'declaration_date',
        label: 'Declaration Date',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {formatDateText(val)}
          </span>
        ),
      },
      {
        key: 'declaration_status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val, row) => (
          <StatusBadge value={row?.declaration_status_display || row?.status_display || val} />
        ),
      },
    ],
    [basePath]
  );

  const actions = MY_INVESTMENT_CONFIG.listActions;

  return { columns, actions };
};

export default useEmployeeInvestmentRequestTableConfig;

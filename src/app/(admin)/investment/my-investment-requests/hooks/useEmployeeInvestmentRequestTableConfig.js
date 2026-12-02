import { useMemo } from 'react';
import {
  makeCurrencyColumn,
  makeDateColumn,
  makeEntityLinkColumn,
  makeStatusColumn,
} from '@/core';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

export const useEmployeeInvestmentRequestTableConfig = ({
  basePath = MY_INVESTMENT_CONFIG.basePath,
} = {}) => {
  const columns = useMemo(
    () => [
      makeEntityLinkColumn({
        key: 'investment_type',
        label: 'Investment Type',
        basePath,
        underlineOnHover: true,
        variant: 'body-emphasis',
        getLabel: (row, val) => row?.investment_type_display || val,
        getSubText: (row) => (row?.fiscal_year ? `Fiscal Year: ${row.fiscal_year}` : undefined),
      }),
      makeCurrencyColumn({
        key: 'investment_amount',
        label: 'Investment Amount',
      }),
      makeDateColumn({
        key: 'investment_date',
        label: 'Investment Date',
        align: 'center',
      }),
      makeDateColumn({
        key: 'maturity_date',
        label: 'Maturity Date',
        align: 'center',
      }),
      makeDateColumn({
        key: 'declaration_date',
        label: 'Declaration Date',
        align: 'center',
      }),
      makeStatusColumn({
        key: 'declaration_status',
        displayKey: 'declaration_status_display',
        getValue: (row, val) => row?.declaration_status_display || row?.status_display || val,
      }),
    ],
    [basePath]
  );

  const actions = MY_INVESTMENT_CONFIG.listActions;

  return { columns, actions };
};

export default useEmployeeInvestmentRequestTableConfig;

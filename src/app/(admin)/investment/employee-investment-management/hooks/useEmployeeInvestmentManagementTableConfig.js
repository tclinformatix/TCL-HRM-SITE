import { useMemo } from 'react';
import {
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';

export const useEmployeeInvestmentManagementTableConfig = ({ basePath } = {}) => {
  const effectiveBasePath = basePath || EMPLOYEE_INVESTMENT_CONFIG.basePath;

  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        basePath: effectiveBasePath,
        underlineOnHover: true,
      }),
      makeTextMetaColumn({
        key: 'investment_type',
        label: 'Investment Type',
        getPrimary: (row, val) => row?.investment_type_display || val,
        getSecondary: (row) => (row?.fiscal_year ? `Fiscal Year: ${row.fiscal_year}` : undefined),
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
    [effectiveBasePath]
  );

  const actions = EMPLOYEE_INVESTMENT_CONFIG.listActions;

  return { columns, actions };
};

export default useEmployeeInvestmentManagementTableConfig;

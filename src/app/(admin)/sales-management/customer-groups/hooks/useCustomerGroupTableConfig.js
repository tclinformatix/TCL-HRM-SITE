import { useMemo } from 'react';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core';

export function useCustomerGroupTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        width: 110,
      }),
      makeTextColumn({
        key: 'name',
        label: 'Group',
        width: 220,
        weight: 'semibold',
      }),
      makeTextColumn({
        key: 'default_payment_term_name',
        label: 'Default Term',
        width: 160,
      }),
      makeTextColumn({
        key: 'ar_account_name',
        label: 'Receivable Account',
        width: 220,
      }),
      makeCurrencyColumn({
        key: 'default_credit_limit',
        label: 'Default Credit Limit',
        width: 155,
      }),
      defineColumn({
        key: 'customer_count',
        label: 'Customers',
        align: 'center',
        width: 100,
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => <StatusBadge value={value} />,
      }),
    ],
    []
  );

  return { columns };
}

export default useCustomerGroupTableConfig;

import { useMemo } from 'react';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeTextColumn,
} from '@/core';
import { describeTerm } from '../../customers/utils/helper';

export function usePaymentTermTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        width: 110,
      }),
      makeTextColumn({
        key: 'name',
        label: 'Payment Term',
        width: 220,
        weight: 'semibold',
      }),
      defineColumn({
        key: 'description',
        label: 'Schedule',
        width: 260,
        render: (_, record) => describeTerm(record || {}),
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

export default usePaymentTermTableConfig;

import { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';

export function useBonusRecordsTableConfig({ basePath = '/salary/bonus-records' } = {}) {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        basePath,
        underlineOnHover: true,
      }),
      makeTextMetaColumn({
        key: 'bonus_type',
        label: 'Bonus Type',
        getPrimary: (row) => row?.bonus_type_name || row?.bonus_type_details?.bonus_name,
        getSecondary: (row) => row?.bonus_type_code || row?.bonus_type_details?.bonus_code,
      }),
      defineColumn({
        key: 'pay_period',
        label: 'Pay Period',
        render: (_, row) => {
          const pp = row?.pay_period_details || {};
          const periodName = row?.pay_period_name || pp?.period_name;
          return <span className="text-body-emphasis fs-13">{periodName || '—'}</span>;
        },
      }),
      makeCurrencyColumn({
        key: 'bonus_amount',
        label: 'Bonus Amount',
        tone: 'muted',
        getValue: (row, value) => value ?? row?.bonus_amount,
      }),
      makeCurrencyColumn({
        key: 'calculated_amount',
        label: 'Calculated Amount',
        weight: 'bold',
        getValue: (row, value) => value ?? row?.calculated_amount,
      }),
      makeDateColumn({
        key: 'bonus_date',
        label: 'Bonus Date',
        align: 'center',
        getValue: (row, value) => value ?? row?.bonus_date,
      }),
      makeStatusColumn({
        getValue: (row, value) => value ?? row?.status,
      }),
    ],
    [basePath]
  );

  return { columns };
}

export default useBonusRecordsTableConfig;

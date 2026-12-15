import { useMemo } from 'react';
import {
  makeCodeColumn,
  makeDateColumn,
  makeItemColumn,
  makeStatusColumn,
} from '@/core';

export const useBatchTableConfig = ({ hideItemColumn = false } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'batch_number',
        label: 'Batch Number',
        width: 160,
        asBadge: false,
        copyable: false,
      }),
      ...(!hideItemColumn
        ? [
            makeItemColumn({
              key: 'item_name',
              label: 'Item',
              codeKey: 'item_sku',
              width: 240,
              wrap: true,
            }),
          ]
        : []),
      makeDateColumn({
        key: 'manufacture_date',
        label: 'Manufacture Date',
        align: 'center',
        width: 150,
        tone: 'emphasis',
      }),
      makeDateColumn({
        key: 'expiry_date',
        label: 'Expiry Date',
        align: 'center',
        width: 150,
        tone: 'emphasis',
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 110,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    [hideItemColumn]
  );

  return { columns };
};

export default useBatchTableConfig;

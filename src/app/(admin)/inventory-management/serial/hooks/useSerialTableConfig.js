import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCodeColumn,
  makeItemColumn,
  makeStatusColumn,
  smartHumanizeLabel,
} from '@/core';

export const useSerialTableConfig = ({ hideItemColumn = false } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'serial_no',
        label: 'Serial Number',
        width: 220,
        asBadge: false,
        copyable: false,
      }),
      ...(!hideItemColumn
        ? [
            makeItemColumn({
              key: 'item_name',
              label: 'Item',
              codeKey: (r) => r.item_code || r.item_sku,
              width: 240,
              wrap: true,
            }),
          ]
        : []),
      makeBadgeColumn({
        key: 'status',
        label: 'Status',
        align: 'start',
        width: 150,
        variant: 'info',
        badgeClassName: 'font-monospace',
        displayKey: 'status_display',
        getValue: (r) => (r?.status ? smartHumanizeLabel(String(r.status)) : r?.status),
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Active State',
        align: 'center',
        width: 120,
        displayKey: null,
        getValue: (r) => (r?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    [hideItemColumn]
  );

  return { columns };
};

export default useSerialTableConfig;

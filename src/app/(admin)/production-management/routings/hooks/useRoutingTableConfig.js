import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';

export function useRoutingTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Code',
        width: 150,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'name',
        label: 'Name',
        width: 240,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'item_name',
        label: 'For Item',
        width: 200,
        render: (v) => v || <span className="text-muted">Any item</span>,
      }),
      defineColumn({
        key: 'operation_count',
        label: 'Operations',
        width: 110,
        align: 'end',
      }),
      defineColumn({
        key: 'in_use',
        label: 'Used by BOM',
        width: 130,
        align: 'center',
        render: (v) => (v ? 'Yes' : '—'),
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        width: 110,
        align: 'center',
        render: (v) => <StatusBadge value={v ? 'active' : 'inactive'} />,
      }),
    ],
    []
  );

  return { columns };
}

export default useRoutingTableConfig;

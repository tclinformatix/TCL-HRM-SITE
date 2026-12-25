import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  WORK_CENTER_KINDS,
  labelOf,
  money,
  rateTotal,
} from '@/components/production/productionHelpers';

export function useWorkCenterTableConfig() {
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
        width: 220,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'kind',
        label: 'Kind',
        width: 140,
        render: (v) => labelOf(WORK_CENTER_KINDS, v),
      }),
      defineColumn({
        key: 'parent_name',
        label: 'Inside',
        width: 160,
        render: (v) => v || '—',
      }),
      makeTextColumn({
        key: 'cost_center_name',
        label: 'Cost Center',
        width: 180,
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 160,
        render: (v) => v || '—',
      }),
      defineColumn({
        key: 'current_rate',
        label: 'Current Rate',
        width: 160,
        align: 'end',
        render: (v) =>
          v ? (
            `${money(rateTotal(v))} ${v.rate_basis === 'PER_UNIT' ? '/ unit' : '/ h'}`
          ) : (
            <span className="text-danger">No rate</span>
          ),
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

export default useWorkCenterTableConfig;

import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  MRP_RUN_STATUSES,
  labelOf,
} from '@/components/production/productionHelpers';

export function useMrpTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_no',
        label: 'Run No.',
        width: 190,
        underlineOnHover: true,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({ key: 'as_of', label: 'Run Date', width: 120 }),
      defineColumn({
        key: 'horizon_date',
        label: 'Horizon',
        width: 120,
        render: (v) => v || '—',
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 170,
        render: (v) => v || 'Whole company',
      }),
      defineColumn({
        key: 'produce_count',
        label: 'To Produce',
        width: 110,
        align: 'end',
      }),
      defineColumn({
        key: 'purchase_count',
        label: 'To Buy',
        width: 100,
        align: 'end',
      }),
      defineColumn({
        key: 'created_by_name',
        label: 'Run By',
        width: 160,
        render: (v) => v || '—',
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(MRP_RUN_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useMrpTableConfig;

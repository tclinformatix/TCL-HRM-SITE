import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import { BOM_STATUSES, labelOf } from '@/components/production/productionHelpers';

export function useBomTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Code',
        width: 150,
        render: (v, r) => (
          <span className="font-monospace">
            {v} <span className="text-muted">v{r.version}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Name',
        width: 200,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'item_name',
        label: 'Makes',
        width: 200,
        render: (v, r) => (
          <span>
            {v} <span className="text-muted fs-11">{r.item_sku}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'output_quantity',
        label: 'Batch',
        width: 110,
        align: 'end',
        render: (v, r) => `${Number(v)} ${r.output_uom_symbol}`,
      }),
      defineColumn({
        key: 'component_count',
        label: 'Components',
        width: 110,
        align: 'end',
      }),
      defineColumn({
        key: 'routing_code',
        label: 'Routing',
        width: 150,
        render: (v) => v || '—',
      }),
      defineColumn({
        key: 'is_default',
        label: 'Default',
        width: 90,
        align: 'center',
        render: (v) => (v ? 'Yes' : '—'),
      }),
      defineColumn({
        key: 'valid_from',
        label: 'Valid From',
        width: 120,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
        render: (v) => (
          <StatusBadge value={v} status_display={labelOf(BOM_STATUSES, v)} />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useBomTableConfig;

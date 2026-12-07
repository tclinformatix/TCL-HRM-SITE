import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  TRUE_UP_STATUSES,
  absorptionTone,
  labelOf,
  money,
} from '@/components/production/productionHelpers';

export function useOverheadTrueUpTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_no',
        label: 'Run No.',
        width: 190,
        underlineOnHover: true,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'period_name',
        label: 'Period',
        width: 180,
        render: (v, r) => (
          <span>
            {v}{' '}
            <span className="text-muted fs-11">
              {r.date_from} → {r.date_to}
            </span>
          </span>
        ),
      }),
      defineColumn({
        key: 'total_actual',
        label: 'Actual Spend',
        width: 140,
        align: 'end',
        render: (v) => money(v),
      }),
      defineColumn({
        key: 'total_absorbed',
        label: 'Absorbed',
        width: 140,
        align: 'end',
        render: (v) => money(v),
      }),
      defineColumn({
        key: 'total_variance',
        label: 'Gap',
        width: 140,
        align: 'end',
        render: (v) => {
          const t = absorptionTone(v);
          return (
            <span className={`font-monospace ${t.className}`} title={t.label}>
              {money(v)}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(TRUE_UP_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useOverheadTrueUpTableConfig;

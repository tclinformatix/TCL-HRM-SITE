import { DETAILS_ACTIONS } from '@/core';
import {
  RATE_BASES,
  labelOf,
  money,
  rateTotal,
  weeklyHours,
} from '@/components/production/productionHelpers';

export const buildWorkCenterSections = (record) => {
  if (!record) return [];
  const current = record.current_rate;
  return [
    {
      title: 'Work Center',
      icon: 'solar:settings-minimalistic-broken',
      guideAnchor: 'work-centers/detail.overview',
      colProps: { lg: 7 },
      columns: 2,
      fields: [
        { label: 'Inside', key: 'parent_name', render: (v) => v || '—' },
        { label: 'Cost Center', key: 'cost_center_name' },
        { label: 'Warehouse', key: 'warehouse_name', render: (v) => v || '—' },
        {
          label: 'Capacity',
          key: 'capacity_per_hour',
          render: (v, rec) =>
            v ? `${Number(v)} ${rec.capacity_uom_symbol || ''} / h` : '—',
        },
        {
          label: 'Hours per Day',
          key: 'hours_per_day',
          render: (v) => (v != null ? String(Number(v)) : '—'),
        },
        {
          label: 'Working Days',
          key: 'working_days_label',
          render: (v, rec) =>
            `${v || '—'} · ${weeklyHours(rec.hours_per_day, rec.working_days || [])} h / week`,
        },
        ...(record.remarks
          ? [{ label: 'Remarks', key: 'remarks', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
    {
      title: 'Rate in Force Today',
      icon: 'solar:wallet-money-broken',
      colProps: { lg: 5 },
      columns: 2,
      fields: current
        ? [
            {
              label: 'Since',
              key: 'current_rate.valid_from',
              render: () => current.valid_from,
            },
            {
              label: 'Charged',
              key: 'current_rate.rate_basis',
              render: () => labelOf(RATE_BASES, current.rate_basis),
            },
            {
              label: 'Labour',
              key: 'current_rate.labour_rate',
              render: () => money(current.labour_rate),
            },
            {
              label: 'Machine',
              key: 'current_rate.machine_rate',
              render: () => money(current.machine_rate),
            },
            {
              label: 'Overhead',
              key: 'current_rate.overhead_rate',
              render: () => money(current.overhead_rate),
            },
            {
              label: 'Total',
              key: 'current_rate',
              render: () => (
                <span className="fw-bold">{money(rateTotal(current))}</span>
              ),
            },
          ]
        : [
            {
              label: 'Status',
              key: 'current_rate',
              xl: 12,
              lg: 12,
              sm: 12,
              render: () => (
                <span className="text-danger fs-13">
                  No rate has started yet — operations here are costed at zero.
                </span>
              ),
            },
          ],
    },
  ];
};

export const WORK_CENTERS_DETAIL_CONFIG = {
  guideId: 'work-centers/detail',
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  sections: buildWorkCenterSections,
};

export default WORK_CENTERS_DETAIL_CONFIG;

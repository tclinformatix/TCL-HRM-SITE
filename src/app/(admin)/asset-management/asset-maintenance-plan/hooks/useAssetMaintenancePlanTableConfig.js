import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  formatCeil3Decimals,
  makeBooleanColumn,
  makeDateColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetMaintenancePlanTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'asset',
        label: 'Asset Details',
        underlineOnHover: true,
        render: (_, record) => (
          <div className="d-flex flex-column gap-1">
            <span className="fw-semibold text-dark">{record?.asset_name || '—'}</span>
            <AppBadge variant="secondary" size="sm" className="font-monospace align-self-start">
              {record?.asset_code ?? '—'}
            </AppBadge>
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Plan Name',
        render: (value) => truncateText(value || '—', 22),
      }),
      defineColumn({
        key: 'interval_days',
        label: 'Interval (Days)',
        align: 'center',
        render: (value) => (value !== null && value !== undefined ? `${value} days` : '—'),
      }),
      defineColumn({
        key: 'interval_hours',
        label: 'Interval (Hours)',
        align: 'center',
        render: (value) => (value !== null && value !== undefined ? `${value} hrs` : '—'),
      }),
      makeDateColumn({
        key: 'next_due_date',
        label: 'Next Due Date',
        align: 'center',
      }),
      makeDateColumn({
        key: 'last_service_date',
        label: 'Last Service Date',
        align: 'center',
      }),
      defineColumn({
        key: 'last_service_hour_meter',
        label: 'Last Service Meter',
        align: 'end',
        render: (value) =>
          value !== null && value !== undefined && value !== '' ? (
            <span className="font-monospace">{formatCeil3Decimals(value)} hrs</span>
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'next_due_hours',
        label: 'Next Due Hours',
        align: 'end',
        render: (value) =>
          value !== null && value !== undefined && value !== '' ? (
            <span className="font-monospace">{formatCeil3Decimals(value)} hrs</span>
          ) : (
            '—'
          ),
      }),
      makeBooleanColumn({
        key: 'active',
        label: 'Status',
        align: 'center',
        trueLabel: 'Active',
        falseLabel: 'Inactive',
        falseVariant: 'danger',
        pill: false,
      }),
    ],
    []
  );

  return { columns };
};

export default useAssetMaintenancePlanTableConfig;

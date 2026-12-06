import { useMemo } from 'react';
import { StatusBadge } from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_code',
        label: 'Code',
        copyable: true,
        render: (value) => (
          <div className="text-wrap text-secondary font-monospace">{value ?? '—'}</div>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => (
          <span className="fw-medium text-dark">{truncateText(value || '—', 25)}</span>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 20)}</span>
            <small className="text-muted">
              {truncateText(row?.sub_category_name || row?.sub_category || '—', 16)}
            </small>
          </div>
        ),
      },
      {
        key: 'custodian',
        label: 'Custodian',
        render: (value, row) => truncateText(row?.custodian_name || value || '—', 16),
      },
      {
        key: 'current_location',
        label: 'Location',
        render: (value, row) => truncateText(row?.current_location_name || value || '—', 16),
      },
      {
        key: 'purchase_date',
        label: 'Purchase Date',
        align: 'center',
        render: (value) => {
          if (!value) return '—';
          const d = new Date(value);
          return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
        },
      },
      {
        key: 'purchase_cost',
        label: 'Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return (
            <span className="font-monospace text-dark">
              {new Intl.NumberFormat('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }).format(value)}
            </span>
          );
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value) => (value ? <StatusBadge value={value} /> : '—'),
      },
    ],
    []
  );

  return { columns };
};

export default useAssetTableConfig;

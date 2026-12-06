import { useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';

const truncateText = (text, maxLength = 25) => {
  if (!text) return '—';
  const str = String(text);
  return str.length > maxLength ? `${str.slice(0, maxLength)}…` : str;
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-GB');
};

export const useMyAssetRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'category',
        label: 'Category',
        underlineOnHover: true,
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-semibold">
              {truncateText(
                row?.category?.category_name || row?.category?.name || row?.category_name || value,
                25
              )}
            </span>
            <small className="text-muted">
              {truncateText(
                row?.sub_category_name || row?.sub_category?.name || row?.sub_category,
                22
              )}
            </small>
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        render: (value) => (
          <div className="fs-13 text-dark" style={{ minWidth: '90px', whiteSpace: 'normal' }}>
            {truncateText(value, 25)}
          </div>
        ),
      },
      {
        key: 'created_at',
        label: 'Date',
        render: formatDate,
      },
      {
        key: 'request_type',
        label: 'Type',
        align: 'center',
        render: (value) => (
          <AppBadge
            variant={String(value || '').toUpperCase() === 'PROJECT' ? 'info' : 'primary'}
            size="sm"
          >
            {value ? String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase() : '—'}
          </AppBadge>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        render: (value) =>
          truncateText(
            typeof value === 'object' ? value?.project_name || value?.project_code : value,
            16
          ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        render: (value) => (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {value ?? 1}
          </AppBadge>
        ),
      },
      {
        key: 'required_date',
        label: 'Required By',
        render: formatDate,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value, row) => <StatusBadge value={value} status_display={row?.status_display} />,
      },
      {
        key: 'asset_assignment_status',
        label: 'Asset Assignment',
        align: 'center',
        render: (value) => <StatusBadge value={value || 'Pending'} />,
      },
    ],
    []
  );

  return { columns };
};

export default useMyAssetRequestTableConfig;

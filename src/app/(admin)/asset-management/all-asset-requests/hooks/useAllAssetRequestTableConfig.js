import { useMemo } from 'react';
import { AppBadge, StatusBadge, formatDateText } from '@/core';
import { truncateText } from '@/utils/text';

export const useAllAssetRequestTableConfig = ({ onAssign } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'requester',
        label: 'Requester',
        underlineOnHover: true,
        render: (value) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark">{value?.employee_name || '—'}</span>
            <small className="text-muted font-monospace">{value?.employee_id || ''}</small>
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        render: (value) => (
          <div className="fs-13 text-dark" style={{ minWidth: '100px', whiteSpace: 'normal' }}>
            {truncateText(value, 28)}
          </div>
        ),
      },
      {
        key: 'created_at',
        label: 'Date',
        render: (v) => formatDateText(v),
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
        key: 'category',
        label: 'Category',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">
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
        render: (v) => formatDateText(v),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value, row) => <StatusBadge value={value} status_display={row?.status_display} />,
      },
      {
        key: 'asset_assignment_status',
        label: 'Assignment',
        align: 'center',
        render: (value) => <StatusBadge value={value || 'Pending'} />,
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      ...(typeof onAssign === 'function'
        ? [
            {
              key: 'assign',
              label: 'Assign Asset',
              icon: 'solar:box-broken',
              variant: 'outline-primary',
              permission: 'assign',
              visibleWhen: (row) =>
                String(row?.status || '').toUpperCase() === 'APPROVED' &&
                String(row?.asset_assignment_status || '').toUpperCase() !== 'ASSIGNED',
              onClick: onAssign,
            },
          ]
        : []),
      { key: 'history' },
    ],
    [onAssign]
  );

  return { columns, actions };
};

export default useAllAssetRequestTableConfig;

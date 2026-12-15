import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useAllAssetRequestTableConfig = ({ onAssign } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'requester',
        label: 'Requester',
        underlineOnHover: true,
        render: (value) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark">{value?.employee_name || '—'}</span>
            <small className="text-muted font-monospace">{value?.employee_id || ''}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        render: (value) => (
          <div className="fs-13 text-dark" style={{ minWidth: '100px', whiteSpace: 'normal' }}>
            {truncateText(value, 28)}
          </div>
        ),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Date',
        tone: 'default',
      }),
      makeBadgeColumn({
        key: 'request_type',
        label: 'Type',
        align: 'center',
        variant: (value) => (String(value || '').toUpperCase() === 'PROJECT' ? 'info' : 'primary'),
        getValue: (row) =>
          row?.request_type
            ? String(row.request_type).charAt(0).toUpperCase() +
              String(row.request_type).slice(1).toLowerCase()
            : row?.request_type,
      }),
      defineColumn({
        key: 'project',
        label: 'Project',
        render: (value) =>
          truncateText(
            typeof value === 'object' ? value?.project_name || value?.project_code : value,
            16
          ),
      }),
      defineColumn({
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
      }),
      makeBadgeColumn({
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        variant: 'secondary',
        badgeClassName: 'font-monospace',
        getValue: (row) => row?.quantity ?? 1,
      }),
      makeDateColumn({
        key: 'required_date',
        label: 'Required By',
        tone: 'default',
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
      makeStatusColumn({
        key: 'asset_assignment_status',
        label: 'Assignment',
        align: 'center',
        displayKey: null,
        defaultValue: 'Pending',
      }),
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

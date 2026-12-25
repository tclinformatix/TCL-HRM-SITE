import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useMyAssetRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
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
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        render: (value) => (
          <div className="fs-13 text-dark" style={{ minWidth: '90px', whiteSpace: 'normal' }}>
            {truncateText(value, 25)}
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
        label: 'Asset Assignment',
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
      {
        key: 'delete',
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'DRAFT',
      },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useMyAssetRequestTableConfig;

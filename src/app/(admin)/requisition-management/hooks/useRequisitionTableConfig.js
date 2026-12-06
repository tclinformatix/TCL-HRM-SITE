'use client';

import React, { useMemo } from 'react';
import {
  defineColumn,
  makeEntityLinkColumn,
  makeDateColumn,
  makeCurrencyColumn,
  makeBadgeColumn,
  AppBadge,
} from '@/core';
import { PRIORITY_COLORS } from '../requisition-list/utils/helper';

export function useRequisitionTableConfig({ from = null } = {}) {
  const columns = useMemo(
    () => [
      makeEntityLinkColumn({
        key: 'requisition_no',
        label: 'Requisition No.',
        width: 170,
        copyable: true,
        getLabel: (row) => row?.requisition_no,
        getHref: (row) =>
          row?.id
            ? `/requisition-management/requisition-details/${row.id}${from ? `?from=${from}` : ''}`
            : undefined,
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project Name',
        render: (val, row) => (
          <span>
            <span className="fw-medium">{val || '—'}</span>
            {row?.project_short_name && (
              <span className="d-block text-muted small">{row.project_short_name}</span>
            )}
          </span>
        ),
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        width: 280,
        render: (val) => (
          <div
            style={{
              minWidth: 150,
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitLineClamp: 4,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontSize: 13,
            }}
            title={val || undefined}
          >
            {val || '—'}
          </div>
        ),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created On',
      }),
      makeDateColumn({
        key: 'required_by_date',
        label: 'Required By',
      }),
      defineColumn({
        key: 'created_by_name',
        label: 'Creator',
        render: (val, row) => (
          <span>
            <span className="fw-medium">{val || '—'}</span>
            {row?.created_by && (
              <small className="d-block text-muted font-monospace">{row.created_by}</small>
            )}
          </span>
        ),
      }),
      makeBadgeColumn({
        key: 'line_item_count',
        label: 'Items',
        variant: 'secondary',
        pill: true,
        align: 'center',
        getValue: (row) => String(row?.line_item_count ?? 0),
      }),
      makeCurrencyColumn({
        key: 'total_amount',
        label: 'Total Amount',
        align: 'end',
      }),
      defineColumn({
        key: 'priority_display',
        label: 'Priority',
        align: 'center',
        render: (val, row) => (
          <AppBadge variant={PRIORITY_COLORS[row?.priority] || 'secondary'} size="sm">
            {val || row?.priority || '—'}
          </AppBadge>
        ),
      }),
      {
        key: 'status_display',
        label: 'Status',
      },
    ],
    [from]
  );

  return { columns };
}

export default useRequisitionTableConfig;

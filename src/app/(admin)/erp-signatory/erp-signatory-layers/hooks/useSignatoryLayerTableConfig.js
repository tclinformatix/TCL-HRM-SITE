'use client';

import React, { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeTextColumn,
  makeDateColumn,
  AppBadge,
} from '@/core';

const MAX_VISIBLE_SIGNATORIES = 3;

export function useSignatoryLayerTableConfig({ onViewSignatories } = {}) {
  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'layer_number',
        label: 'Layer',
        variant: 'primary',
        pill: true,
        align: 'center',
        getValue: (row) => (row?.layer_number != null ? `Layer ${row.layer_number}` : null),
      }),
      makeTextColumn({
        key: 'name',
        label: 'Layer Name',
        weight: 'semibold',
      }),
      defineColumn({
        key: 'signatories',
        label: 'Assigned Signatories',
        align: 'start',
        render: (val, row) => {
          const list = Array.isArray(val) ? val : [];
          if (list.length === 0) {
            return <span className="text-muted fs-12 fst-italic">No signatories assigned</span>;
          }

          const visible = list.slice(0, MAX_VISIBLE_SIGNATORIES);
          const remaining = list.length - visible.length;
          const clickable = typeof onViewSignatories === 'function';

          return (
            <div
              className={`d-flex flex-wrap align-items-center gap-1 ${clickable ? 'cursor-pointer' : ''}`.trim()}
              onClick={
                clickable
                  ? (e) => {
                      e.stopPropagation();
                      onViewSignatories(row);
                    }
                  : undefined
              }
              title={clickable ? 'Click to view all assigned signatories' : undefined}
            >
              {visible.map((sig, idx) => (
                <AppBadge
                  key={sig.employee_id || sig.id || idx}
                  variant="secondary"
                  size="sm"
                >
                  {sig.employee_full_name || sig.employee_id}
                </AppBadge>
              ))}
              {remaining > 0 && (
                <AppBadge variant="info" size="sm" pill>
                  +{remaining} more
                </AppBadge>
              )}
            </div>
          );
        },
      }),
      makeBadgeColumn({
        key: 'signatories_count',
        label: 'Approvers',
        variant: 'info',
        pill: true,
        align: 'center',
        getValue: (row) =>
          String(
            row?.signatories_count ??
              (Array.isArray(row?.signatories) ? row.signatories.length : 0)
          ),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created',
      }),
    ],
    [onViewSignatories]
  );

  return { columns };
}

export default useSignatoryLayerTableConfig;

import React, { useMemo } from 'react';
import { AppBadge, TableLink, formatDateText, formatTime } from '@/core';
import { truncateText } from '@/utils/text';

const joinRelationNames = (list) => {
  if (!Array.isArray(list) || list.length === 0) return '—';
  const names = list.map((item) => item?.name || item?.title).filter(Boolean);
  return names.length > 0 ? names.join(', ') : '—';
};

/**
 * Work Shift Listing Table Configuration Hook.
 * Strictly returns `{ columns }` only; listActions are inherited from WORKSHIFTS_CONFIG.
 */
export function useWorkShiftTableConfig({ basePath } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Shift Name',
        underlineOnHover: true,
        render: (val, row) => (
          <TableLink basePath={basePath} id={row?.id}>
            {truncateText(val || '', 30)}
          </TableLink>
        ),
      },
      {
        key: 'company',
        label: 'Company',
        render: (_, row) => {
          const companyName = joinRelationNames(row?.company);
          return <span className="text-muted fs-13">{truncateText(companyName, 30)}</span>;
        },
      },
      {
        key: 'location',
        label: 'Location',
        render: (_, row) => {
          const locationName = joinRelationNames(row?.location);
          return <span className="text-muted fs-13">{truncateText(locationName, 30)}</span>;
        },
      },
      {
        key: 'department',
        label: 'Department',
        render: (_, row) => {
          const deptName = joinRelationNames(row?.department);
          return <span className="text-muted fs-13">{truncateText(deptName, 30)}</span>;
        },
      },
      {
        key: 'time_window',
        label: 'Shift Time',
        render: (_, row) => {
          const start = row?.start_time ? formatTime(row.start_time) : '—';
          const end = row?.end_time ? formatTime(row.end_time) : '—';
          return (
            <div className="d-flex flex-column gap-1">
              <span className="fw-medium text-body">{`${start} – ${end}`}</span>
              {row?.is_night_shift && (
                <div>
                  <AppBadge variant="danger" size="sm">
                    Night Shift
                  </AppBadge>
                </div>
              )}
            </div>
          );
        },
      },
      {
        key: 'break_duration_minutes',
        label: 'Break',
        align: 'center',
        render: (val) => <span className="text-body fs-13 font-monospace">{`${val ?? 0} m`}</span>,
      },
      {
        key: 'grace_period_minutes',
        label: 'Grace Period',
        align: 'center',
        render: (val) => <span className="text-body fs-13 font-monospace">{`${val ?? 0} m`}</span>,
      },
      {
        key: 'created_at',
        label: 'Created',
        render: (val) => (
          <span className="text-muted fs-13">{val ? formatDateText(val) : '—'}</span>
        ),
      },
    ],
    [basePath]
  );

  return { columns };
}

export default useWorkShiftTableConfig;

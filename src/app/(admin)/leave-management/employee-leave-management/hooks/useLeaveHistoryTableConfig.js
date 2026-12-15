import React, { useMemo } from 'react';
import {
  AppBadge,
  TableLink,
  makeDateColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

export const useLeaveHistoryTableConfig = ({ leaveHref } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'leave_type',
        label: 'Leave Type',
        render: (val, row) => (
          <TableLink href={leaveHref?.(row.id)}>
            <AppBadge variant="primary" size="md">
              {val || '—'}
            </AppBadge>
          </TableLink>
        ),
      },
      makeDateColumn({
        key: 'leave_start_date',
        label: 'Start Date',
        tone: 'emphasis',
      }),
      makeDateColumn({
        key: 'leave_end_date',
        label: 'End Date',
        tone: 'emphasis',
      }),
      makeQuantityColumn({
        key: 'leave_days',
        label: 'Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: 'secondary',
        badgeSize: 'md',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeStatusColumn(),
    ],
    [leaveHref]
  );

  return { columns };
};

export default useLeaveHistoryTableConfig;

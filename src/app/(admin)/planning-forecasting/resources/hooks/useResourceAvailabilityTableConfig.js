import { useMemo } from 'react';
import {
  defineColumn,
  formatCeil3Decimals,
  makeDateColumn,
} from '@/core';

export const useResourceAvailabilityTableConfig = ({ reasonChoice = {} } = {}) => {
  const columns = useMemo(
    () => [
      makeDateColumn({
        key: 'date',
        label: 'Date',
        align: 'center',
        tone: 'emphasis',
      }),
      defineColumn({
        key: 'hours',
        label: 'Available Hours',
        align: 'end',
        render: (_, row) => {
          const val = row.hours != null ? row.hours : row.available_hours;
          return (
            <span className="font-monospace text-dark">
              {val != null ? formatCeil3Decimals(val) : '—'}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        render: (_, row) => (
          <span className="text-muted small">
            {reasonChoice[row.reason] || row.reason || row.note || '—'}
          </span>
        ),
      }),
    ],
    [reasonChoice]
  );

  return { columns };
};

export default useResourceAvailabilityTableConfig;

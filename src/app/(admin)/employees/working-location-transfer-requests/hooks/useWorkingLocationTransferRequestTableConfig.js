import { useMemo } from 'react';
import { defineColumn, StatusBadge, formatDateText } from '@/core';

export const useWorkingLocationTransferRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'current_location',
        label: 'Current Location',
        underlineOnHover: true,
        align: 'left',
        minWidth: 180,
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body-emphasis fs-13">
              {row?.current_location_details?.name || '—'}
            </span>
            {row?.current_location_details?.location_code && (
              <span className="text-muted fs-11 font-monospace">
                {row.current_location_details.location_code}
              </span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'transferred_location',
        label: 'Transferred Location',
        underlineOnHover: true,
        align: 'left',
        minWidth: 180,
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-primary fs-13">
              {row?.transferred_location_details?.name || '—'}
            </span>
            {row?.transferred_location_details?.location_code && (
              <span className="text-muted fs-11 font-monospace">
                {row.transferred_location_details.location_code}
              </span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'transfer_date',
        label: 'Transfer Date',
        align: 'center',
        minWidth: 120,
        render: (val) => (
          <span className="text-body-emphasis fs-12 font-monospace fw-medium">
            {val ? formatDateText(val) : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'transfer_applied',
        label: 'Applied',
        align: 'center',
        minWidth: 90,
        render: (val) => (val ? 'Yes' : 'No'),
      }),
      defineColumn({
        key: 'created_at',
        label: 'Created At',
        align: 'center',
        minWidth: 120,
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {val ? formatDateText(val) : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        minWidth: 110,
        render: (val, row) => <StatusBadge value={row?.status_display || val || 'Draft'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default useWorkingLocationTransferRequestTableConfig;

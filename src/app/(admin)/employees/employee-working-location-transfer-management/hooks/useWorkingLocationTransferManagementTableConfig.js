import { useMemo } from 'react';
import { defineColumn, StatusBadge, formatDateText } from '@/core';

export const useWorkingLocationTransferManagementTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        align: 'left',
        minWidth: 200,
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body-emphasis fs-13">
              {row?.employee_details?.employee_full_name || '—'}
            </span>
            <div className="d-flex align-items-center gap-1 text-muted fs-11">
              {row?.employee_details?.employee_id && (
                <span className="font-monospace text-primary fw-medium">
                  {row.employee_details.employee_id}
                </span>
              )}
              {row?.employee_details?.employee_designation_name && (
                <span>• {row.employee_details.employee_designation_name}</span>
              )}
            </div>
          </div>
        ),
      }),
      defineColumn({
        key: 'current_location',
        label: 'Current Location',
        align: 'left',
        minWidth: 160,
        render: (_, row) => (
          <span className="fw-medium text-body-emphasis fs-13">
            {row?.current_location_details?.name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'transferred_location',
        label: 'Transferred Location',
        align: 'left',
        minWidth: 160,
        render: (_, row) => (
          <span className="fw-semibold text-primary fs-13">
            {row?.transferred_location_details?.name || '—'}
          </span>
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
        key: 'status',
        label: 'Status',
        align: 'center',
        minWidth: 110,
        render: (val, row) => <StatusBadge value={row?.status_display || val || 'Draft'} />,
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
    ],
    []
  );

  return { columns };
};

export default useWorkingLocationTransferManagementTableConfig;

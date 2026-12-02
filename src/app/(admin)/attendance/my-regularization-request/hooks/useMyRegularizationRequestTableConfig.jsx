import React, { useMemo } from 'react';
import {
  defineColumn,
  formatTime,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Table Column Configuration for My Regularization Request.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useMyRegularizationRequestTableConfig({
  basePath = '/attendance/my-regularization-request',
  companyId = '',
} = {}) {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        basePath,
        companyId,
        underlineOnHover: true,
        showMeta: false,
      }),
      makeDateColumn({
        key: 'date',
        label: 'Date',
        tone: 'default',
        getValue: (row) => row?.regularization_details?.date || row?.attendance_details?.date,
      }),
      defineColumn({
        key: 'current_attendance',
        label: 'Current Attendance',
        render: (_, row) => {
          const att = row?.attendance_details || {};
          const checkIn = att.check_in_time ? formatTime(att.check_in_time) : '—';
          const checkOut = att.check_out_time ? formatTime(att.check_out_time) : '—';
          return (
            <div>
              <div className="fw-medium text-body">
                {checkIn} - {checkOut}
              </div>
              <small className="text-muted text-capitalize">
                Status: {att.status || '—'}
              </small>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'requested_attendance',
        label: 'Requested Attendance',
        render: (_, row) => {
          const reg = row?.regularization_details || {};
          const checkIn = reg.requested_check_in_time
            ? formatTime(reg.requested_check_in_time)
            : '—';
          const checkOut = reg.requested_check_out_time
            ? formatTime(reg.requested_check_out_time)
            : '—';
          const isLeave = reg.requested_status === 'on_leave';

          return (
            <div>
              {isLeave ? (
                <div className="fw-medium text-body">On Leave</div>
              ) : (
                <div className="fw-medium text-body">
                  {checkIn} - {checkOut}
                </div>
              )}
              <small className="text-muted text-capitalize">
                Status: {reg.requested_status || '—'}
                {isLeave && reg.requested_leave_type?.leave_type
                  ? ` (${reg.requested_leave_type.leave_type})`
                  : ''}
              </small>
            </div>
          );
        },
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Requested On',
        tone: 'default',
        getValue: (row) => row?.regularization_details?.created_at,
      }),
      makeStatusColumn({
        align: 'start',
        displayKey: null,
        getValue: (row) => row?.regularization_details?.status || 'pending',
      }),
    ],
    [basePath, companyId]
  );

  return { columns };
}

export default useMyRegularizationRequestTableConfig;

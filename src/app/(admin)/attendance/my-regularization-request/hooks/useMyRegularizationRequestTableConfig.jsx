import React, { useMemo } from 'react';
import { StatusBadge, TableLink, formatDate, formatTime } from '@/core';

/**
 * Table Column Configuration for My Regularization Request.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useMyRegularizationRequestTableConfig({
  basePath = '/attendance/my-regularization-request',
  companyId = '',
} = {}) {
  const columns = useMemo(() => {
    const querySuffix = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
    return [
      {
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        render: (_, row) => {
          const emp = row?.employee_details || {};
          return (
            <div>
              <TableLink
                href={`${basePath}/${row.id}${querySuffix}`}
                className="fw-medium text-body"
              >
                {emp.employee_full_name || '—'}
              </TableLink>
              <small className="text-muted d-block">ID: {emp.employee_id || '—'}</small>
            </div>
          );
        },
      },
      {
        key: 'date',
        label: 'Date',
        render: (_, row) => {
          const dateVal = row?.regularization_details?.date || row?.attendance_details?.date;
          return formatDate(dateVal, '—');
        },
      },
      {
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
      },
      {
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
      },
      {
        key: 'created_at',
        label: 'Requested On',
        render: (_, row) => {
          const createdAt = row?.regularization_details?.created_at;
          return createdAt ? formatDate(createdAt, '—') : '—';
        },
      },
      {
        key: 'status',
        label: 'Status',
        render: (_, row) => {
          const status = row?.regularization_details?.status || 'pending';
          return <StatusBadge value={status} />;
        },
      },
    ];
  }, [basePath, companyId]);

  return { columns };
}

export default useMyRegularizationRequestTableConfig;

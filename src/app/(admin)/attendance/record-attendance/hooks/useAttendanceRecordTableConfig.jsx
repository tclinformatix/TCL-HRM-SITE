'use client';

import React, { useMemo } from 'react';
import { Button } from 'react-bootstrap';
import { IconifyIcon, StatusBadge } from '@/core';
import { capitalizeStatus, formatAttendanceTime, safeHref } from '../config/form.config';

const renderTimeHoursLines = (decimalHours) => {
  const numeric = Number(decimalHours);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return <span>0 hours</span>;
  }

  const totalMinutes = Math.round(numeric * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return <span>{minutes} mins</span>;
  }
  if (minutes === 0) {
    return (
      <span>
        {hours} hour{hours > 1 ? 's' : ''}
      </span>
    );
  }
  return (
    <div className="d-flex flex-column align-items-center" style={{ lineHeight: '1.2' }}>
      <span>
        {hours} hour{hours > 1 ? 's' : ''}
      </span>
      <span>{minutes} mins</span>
    </div>
  );
};

/**
 * Table Configuration Hook: Attendance Records
 * Strictly adheres to the Actions Inheritance Protocol: returns ONLY { columns }.
 */
export function useAttendanceRecordTableConfig({ handleNotesView } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        width: '160px',
        render: (_, record) => (
          <div>
            <div className="fw-medium text-body text-underline-hover cursor-pointer">
              {record?.employee_name || 'Unknown Employee'}
            </div>
            <div className="fs-12 text-muted">ID: {record?.employee || '—'}</div>
          </div>
        ),
      },
      {
        key: 'employee_department',
        label: 'Department, Designation & Location',
        width: '200px',
        render: (_, record) => (
          <div>
            <div className="fw-medium text-primary">
              {record?.employee_department || 'N/A'}
            </div>
            <div className="fs-12 text-body">{record?.employee_designation || 'N/A'}</div>
            <div className="fs-12 text-muted">{record?.employee_location || 'N/A'}</div>
          </div>
        ),
      },
      {
        key: 'check_in_time',
        label: 'Check In',
        width: '130px',
        render: (_, record) => (
          <div>
            <div className="fw-medium text-body">
              {formatAttendanceTime(record?.check_in_time)}
            </div>
            <div className="fs-12 text-muted">
              Location: {record?.check_in_location || '—'}
            </div>
            <div className="fs-12 text-muted">
              Method: {record?.check_in_method || '—'}
            </div>
          </div>
        ),
      },
      {
        key: 'check_out_time',
        label: 'Check Out',
        width: '130px',
        render: (_, record) => (
          <div>
            <div className="fw-medium text-body">
              {formatAttendanceTime(record?.check_out_time)}
            </div>
            <div className="fs-12 text-muted">
              Location: {record?.check_out_location || '—'}
            </div>
            <div className="fs-12 text-muted">
              Method: {record?.check_out_method || '—'}
            </div>
          </div>
        ),
      },
      {
        key: 'workhours',
        label: 'Work Hours',
        width: '100px',
        align: 'center',
        render: (value) => (
          <div className="fw-semibold fs-13" style={{ color: '#61b5c9' }}>
            {renderTimeHoursLines(value || 0)}
          </div>
        ),
      },
      {
        key: 'overtime_hours',
        label: 'Overtime Hours',
        width: '110px',
        align: 'center',
        render: (value) => (
          <div className="fw-semibold fs-13" style={{ color: '#de973f' }}>
            {renderTimeHoursLines(value || 0)}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: '120px',
        align: 'start',
        render: (value, record) => {
          const leaveUrl = safeHref(record?.leave_details?.link);
          const regUrl = safeHref(record?.regularization_details?.link);
          return (
          <div className="d-flex flex-column align-items-start gap-1 w-100">
            {record?.leave_details?.applied_for_leave && leaveUrl && (
              <a
                href={leaveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                style={{ fontSize: '11px', cursor: 'pointer' }}
              >
                <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                <span>Applied for Leave</span>
              </a>
            )}
            {record?.regularization_details?.applied_for_regularization && regUrl && (
                <a
                  href={regUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Regularization</span>
                </a>
              )}
            <div
              className="position-relative d-flex align-items-center justify-content-start w-100"
              style={{ minHeight: '24px' }}
            >
              <StatusBadge value={value} status_display={capitalizeStatus(value)} />
              {record?.data_confidence === 'provisional' && (
                <IconifyIcon
                  icon="solar:question-circle-broken"
                  className="text-warning fs-14 position-absolute"
                  style={{
                    top: '50%',
                    right: record?.is_locked ? '20px' : '0',
                    transform: 'translateY(-50%)',
                  }}
                  title={record?.provisional_reason || 'Source punch data may be incomplete'}
                />
              )}
              {record?.is_locked && (
                <IconifyIcon
                  icon="solar:lock-broken"
                  className="text-warning fs-14 position-absolute end-0"
                  style={{ top: '50%', transform: 'translateY(-50%)' }}
                  title="Record is locked"
                />
              )}
            </div>
          </div>
          );
        },
      },
      {
        key: 'display_notes',
        label: 'Punches/Remarks',
        width: '140px',
        align: 'center',
        render: (_, record) => {
          const notesVal = record?.display_notes || record?.diplay_notes || record?.notes;
          const remarksVal = record?.manually_attendance_notes;
          if (!notesVal && !remarksVal) {
            return <span className="text-muted fs-12">—</span>;
          }
          return (
            <Button
              variant="link"
              size="sm"
              className="btn-soft-primary px-2 py-1 border-0 rounded-pill d-inline-flex align-items-center gap-1 text-decoration-none shadow-none"
              style={{ fontSize: '11px', fontWeight: 600, transition: 'all 0.2s ease-in-out' }}
              onClick={(e) => {
                e.stopPropagation();
                handleNotesView?.(notesVal, remarksVal, record?.id);
              }}
              title="View details"
            >
              <IconifyIcon icon="solar:document-text-linear" className="fs-13" />
              <span>View</span>
            </Button>
          );
        },
      },
    ],
    [handleNotesView]
  );

  return { columns };
}

export default useAttendanceRecordTableConfig;

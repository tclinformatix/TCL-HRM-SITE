'use client'

import React, { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useManualAttendanceTableConfig = ({ onEdit, onCreate, can }) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        render: (_, record) => (
          <div className="d-flex align-items-center gap-2">
            <div
              className="avatar-sm d-flex align-items-center justify-content-center bg-light rounded-circle fw-bold text-primary"
              style={{ width: 32, height: 32, flexShrink: 0 }}
            >
              {record.employee_name?.charAt(0).toUpperCase() || 'E'}
            </div>
            <div className="d-flex flex-column">
              <span className="fw-semibold text-dark fs-13">{record.employee_name || 'Unknown'}</span>
              <span className="text-muted fs-11 font-monospace">{record.employee_id}</span>
            </div>
          </div>
        ),
      },
      {
        key: 'designation_department',
        label: 'Designation & Department',
        render: (_, record) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-semibold fs-12">{record.designation || 'Not Assigned'}</span>
            <span className="text-muted fs-11">
              {record.department || 'Not Assigned'} • {record.location || 'Not Assigned'}
            </span>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (_, record) => (
          <div className="d-flex flex-column align-items-center gap-1 w-100">
            {record.applied_for_leave && record.leave_link && (
              <a
                href={record.leave_link}
                target="_blank"
                rel="noopener noreferrer"
                className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                style={{ fontSize: '11px', cursor: 'pointer' }}
              >
                <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                <span>Applied for Leave</span>
              </a>
            )}
            <StatusBadge value={record.status} />
          </div>
        ),
      },
      {
        key: 'leave_type',
        label: 'Leave Info',
        render: (_, record) => {
          if (record.status !== 'on leave') return <span className="text-muted">—</span>
          if (record.leave_link) {
            return (
              <a
                href={record.leave_link}
                target="_blank"
                rel="noreferrer"
                className="text-primary fw-medium fs-12"
              >
                {record.applied_for_leave ? 'Leave Details ↗' : 'On Leave'}
              </a>
            )
          }
          return <span className="text-dark fs-12 fw-medium">On Leave</span>
        },
      },
      {
        key: 'check_in_out',
        label: 'Check In / Out',
        render: (_, record) => {
          if (['absent', 'holiday', 'on leave'].includes(record.status)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-dark fs-12">{record.check_in_time || '--:--'}</span>
              <span className="text-muted fs-11">{record.check_out_time || '--:--'}</span>
            </div>
          )
        },
      },
      {
        key: 'location_in_out',
        label: 'Location In / Out',
        render: (_, record) => {
          if (['absent', 'holiday', 'on leave'].includes(record.status)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column fs-11" style={{ maxWidth: 160 }}>
              <span className="text-dark text-truncate" title={record.check_in_location || ''}>
                {record.check_in_location || '—'}
              </span>
              <span className="text-muted text-truncate" title={record.check_out_location || ''}>
                {record.check_out_location || '—'}
              </span>
            </div>
          )
        },
      },
      {
        key: 'hours_overtime',
        label: 'Hours / OT',
        render: (_, record) => {
          if (['absent', 'holiday', 'on leave'].includes(record.status)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-dark fs-12 fw-semibold">
                {record.workhours ? `${Number(record.workhours).toFixed(1)}h` : '—'}
              </span>
              {record.overtime_hours > 0 && (
                <span className="text-warning fs-11 fw-medium">+{Number(record.overtime_hours).toFixed(1)} OT</span>
              )}
            </div>
          )
        },
      },
      {
        key: 'manually_attendance_notes',
        label: 'Remarks',
        render: (val) => {
          if (!val) return <span className="text-muted">—</span>
          return (
            <span className="text-dark fs-12 text-wrap d-inline-block" style={{ maxWidth: 200 }} title={val}>
              {val}
            </span>
          )
        },
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        title: 'Edit Attendance',
        visibleWhen: (record) => !!record.existing_record,
        visible: () => !!can?.update,
        onClick: onEdit,
      },
      {
        key: 'create',
        title: 'Add Attendance',
        icon: 'solar:add-circle-broken',
        variant: 'soft-primary',
        visibleWhen: (record) => !record.existing_record,
        visible: () => !!can?.create,
        onClick: onCreate,
      },
    ],
    [onEdit, onCreate, can]
  )

  return { columns, actions }
}

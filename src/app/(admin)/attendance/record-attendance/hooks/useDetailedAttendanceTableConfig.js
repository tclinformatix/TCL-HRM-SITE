'use client'

import React, { useMemo } from 'react'
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap'
import { defineColumn, IconifyIcon, StatusBadge } from '@/core'
import { fmtDuration } from '@/components/dashboard/dashboardHelpers'
import { safeHref } from '../config/form.config'

export const useDetailedAttendanceTableConfig = ({ onNotesView }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'date',
        label: 'Date',
        align: 'center',
        render: (val, record) => <span className="fw-medium text-body">{record.date}</span>,
      }),
      defineColumn({
        key: 'weekday',
        label: 'Day',
        align: 'center',
        render: (val, record) => <span className="text-secondary">{record.weekday}</span>,
      }),
      defineColumn({
        key: 'clock_in',
        label: 'Check In',
        align: 'center',
        render: (val, record) => (
          <div>
            <span className="text-body">{record.clock_in}</span>
            {record.check_in_location && record.check_in_location !== 'N/A' && (
              <div className="fs-12 text-muted">{record.check_in_location}</div>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'clock_out',
        label: 'Check Out',
        align: 'center',
        render: (val, record) => (
          <div>
            <span className="text-body">{record.clock_out}</span>
            {record.check_out_location && record.check_out_location !== 'N/A' && (
              <div className="fs-12 text-muted">{record.check_out_location}</div>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'total_worked_hours',
        label: 'Hours',
        align: 'center',
        render: (val, record) => (
          <span className="text-body">{fmtDuration(record.total_worked_hours)}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'start',
        minWidth: '150px',
        render: (val, record) => {
          const leaveUrl = safeHref(record.leave_details?.link)
          const regUrl = safeHref(record.regularization_details?.link)
          return (
          <div className="d-flex flex-column align-items-start gap-1 w-100">
            {record.leave_details?.applied_for_leave && (
              leaveUrl ? (
                <a
                  href={leaveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Leave</span>
                </a>
              ) : (
                <span
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold"
                  style={{ fontSize: '11px' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Leave</span>
                </span>
              )
            )}
            {record.regularization_details?.applied_for_regularization && (
              regUrl ? (
                <a
                  href={regUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Regularization</span>
                </a>
              ) : (
                <span
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold"
                  style={{ fontSize: '11px' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Regularization</span>
                </span>
              )
            )}
            <div className="d-flex align-items-center justify-content-start gap-2 w-100" style={{ minHeight: '24px' }}>
              <StatusBadge value={record.status} />
              {(record.is_holiday || record.is_weekend) ? (
                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  {record.is_holiday && (
                    <OverlayTrigger
                      placement="top"
                      overlay={<Tooltip id={`holiday-tooltip-${record.date || record.id}`}>Holiday</Tooltip>}
                    >
                      <span className="d-inline-flex" style={{ cursor: 'pointer' }}>
                        <IconifyIcon
                          icon="solar:calendar-broken"
                          className="text-warning fs-14"
                        />
                      </span>
                    </OverlayTrigger>
                  )}
                  {record.is_weekend && (
                    <OverlayTrigger
                      placement="top"
                      overlay={<Tooltip id={`weekend-tooltip-${record.date || record.id}`}>Weekend</Tooltip>}
                    >
                      <span className="d-inline-flex" style={{ cursor: 'pointer' }}>
                        <IconifyIcon
                          icon="solar:moon-broken"
                          className="text-secondary fs-14"
                        />
                      </span>
                    </OverlayTrigger>
                  )}
                </div>
              ) : null}
            </div>
          </div>
          )
        },
      }),
      defineColumn({
        key: 'notes',
        label: 'Notes',
        align: 'start',
        render: (val, record) => {
          if (record.notes && record.notes.length > 30) {
            return (
              <div className="d-flex align-items-center justify-content-start w-100 gap-2">
                <span className="text-muted text-truncate" style={{ maxWidth: 'calc(100% - 100px)' }}>
                  {record.notes.substring(0, 30)}...
                </span>
                <Button
                  variant="link"
                  size="sm"
                  className="p-0 text-decoration-none fw-medium text-primary d-inline-flex align-items-center gap-0.5 flex-shrink-0"
                  onClick={() => onNotesView?.(record.notes || record.display_notes || record.diplay_notes, record.manually_attendance_notes, record.id)}
                >
                  <IconifyIcon icon="solar:document-text-broken" className="fs-12" />
                  <small>View More</small>
                </Button>
              </div>
            )
          }
          return <span className="text-muted">{record.notes || 'No notes'}</span>
        },
      }),
    ],
    [onNotesView]
  )

  return { columns }
}

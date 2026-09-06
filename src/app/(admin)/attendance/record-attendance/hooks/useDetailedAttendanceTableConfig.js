'use client'

import React, { useMemo } from 'react'
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'

export const useDetailedAttendanceTableConfig = ({ onNotesView }) => {
  const columns = useMemo(
    () => [
      {
        key: 'date',
        label: 'Date',
        align: 'center',
        render: (val, record) => <span className="fw-medium text-dark">{record.date}</span>,
      },
      {
        key: 'weekday',
        label: 'Day',
        align: 'center',
        render: (val, record) => <span className="text-secondary">{record.weekday}</span>,
      },
      {
        key: 'clock_in',
        label: 'Check In',
        align: 'center',
        render: (val, record) => (
          <div>
            <span className="text-dark d-block">{record.clock_in || '--:--:--'}</span>
            {record.check_in_location && record.check_in_location !== 'N/A' && record.check_in_location !== '—' && (
              <small
                className="text-muted fs-11 d-flex align-items-center justify-content-center gap-1 mt-0.5"
                title={`Check In Location: ${record.check_in_location}`}
              >
                <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                <span className="text-truncate" style={{ maxWidth: '120px' }}>{record.check_in_location}</span>
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'clock_out',
        label: 'Check Out',
        align: 'center',
        render: (val, record) => (
          <div>
            <span className="text-dark d-block">{record.clock_out || '--:--:--'}</span>
            {record.check_out_location && record.check_out_location !== 'N/A' && record.check_out_location !== '—' && (
              <small
                className="text-muted fs-11 d-flex align-items-center justify-content-center gap-1 mt-0.5"
                title={`Check Out Location: ${record.check_out_location}`}
              >
                <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                <span className="text-truncate" style={{ maxWidth: '120px' }}>{record.check_out_location}</span>
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'total_worked_hours',
        label: 'Hours',
        align: 'center',
        render: (val, record) => <span className="text-dark">{record.total_worked_hours}h</span>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'start',
        render: (val, record) => (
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
        ),
      },
      {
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
                  onClick={() => onNotesView?.(record.notes)}
                >
                  <IconifyIcon icon="solar:document-text-broken" className="fs-12" />
                  <small>View More</small>
                </Button>
              </div>
            )
          }
          return <span className="text-muted">{record.notes || 'No notes'}</span>
        },
      },
    ],
    [onNotesView]
  )

  return { columns }
}

'use client'

import React from 'react'
import { Card, CardHeader, CardBody, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import TableView from '@/components/table/TableView'

const DetailedAttendanceTable = ({
  reportType,
  dailyAttendance = [],
  detailedAttendance = [],
  onNotesView,
}) => {
  const records = reportType === 'weekly' ? dailyAttendance : detailedAttendance
  const title = reportType === 'weekly' ? 'Daily Attendance Details' : 'Detailed Attendance Details'

  const columns = [
    {
      key: 'date',
      label: 'Date',
      render: (val, record) => <span className="fw-medium text-dark">{record.date}</span>,
    },
    {
      key: 'weekday',
      label: 'Day',
      render: (val, record) => <span className="text-secondary">{record.weekday}</span>,
    },
    {
      key: 'clock_in',
      label: 'Check In',
      render: (val, record) => <span className="text-dark">{record.clock_in}</span>,
    },
    {
      key: 'clock_out',
      label: 'Check Out',
      render: (val, record) => <span className="text-dark">{record.clock_out}</span>,
    },
    {
      key: 'total_worked_hours',
      label: 'Hours',
      render: (val, record) => <span className="text-dark">{record.total_worked_hours}h</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val, record) => (
        <div className="d-flex align-items-center">
          <StatusBadge value={record.status} />
          {record.is_holiday && <IconifyIcon icon="solar:calendar-broken" className="text-warning ms-2 align-middle" title="Holiday" />}
          {record.is_weekend && <IconifyIcon icon="solar:moon-broken" className="text-secondary ms-2 align-middle" title="Weekend" />}
        </div>
      ),
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (val, record) => {
        if (record.notes && record.notes.length > 30) {
          return (
            <div className="d-flex align-items-center justify-content-between w-100">
              <span className="text-muted text-truncate" style={{ maxWidth: 'calc(100% - 100px)' }}>
                {record.notes.substring(0, 30)}...
              </span>
              <Button
                variant="link"
                size="sm"
                className="p-0 ms-2 text-decoration-none fw-medium text-primary d-inline-flex align-items-center gap-0.5 flex-shrink-0"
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
  ]

  return (
    <Card className="shadow-sm border border-light">
      <CardHeader className="bg-white border-bottom border-light py-3">
        <h6 className="mb-0 fw-semibold text-dark">{title}</h6>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={records}
          columns={columns}
          showSerial={false}
          striped={true}
          bordered={false}
          emptyText="No attendance details found for this period."
          rowClassName={(record) => record.is_non_working_day ? 'bg-light text-muted opacity-75' : ''}
        />
      </CardBody>
    </Card>
  )
}

export default DetailedAttendanceTable

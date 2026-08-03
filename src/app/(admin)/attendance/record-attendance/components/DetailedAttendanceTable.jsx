'use client'

import React from 'react'
import { Card, CardHeader, CardBody, Table, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'

const DetailedAttendanceTable = ({
  reportType,
  dailyAttendance = [],
  detailedAttendance = [],
  onNotesView,
}) => {
  const records = reportType === 'weekly' ? dailyAttendance : detailedAttendance
  const title = reportType === 'weekly' ? 'Daily Attendance Details' : 'Detailed Attendance Details'

  return (
    <Card className="shadow-sm border border-light">
      <CardHeader className="bg-white border-bottom border-light py-3">
        <h6 className="mb-0 fw-semibold text-dark">{title}</h6>
      </CardHeader>
      <CardBody className="p-0">
        <div className="table-responsive">
          <Table striped hover className="align-middle mb-0 fs-13">
            <thead className="table-light">
              <tr>
                <th className="ps-3">Date</th>
                <th>Day</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Hours</th>
                <th>Status</th>
                <th className="pe-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {records?.map((record, idx) => (
                <tr 
                  key={idx} 
                  className={record.is_non_working_day ? 'bg-light text-muted opacity-75' : ''}
                >
                  <td className="ps-3 fw-medium text-dark">{record.date}</td>
                  <td className="text-secondary">{record.weekday}</td>
                  <td className="text-dark">{record.clock_in}</td>
                  <td className="text-dark">{record.clock_out}</td>
                  <td className="text-dark">{record.total_worked_hours}h</td>
                  <td>
                    <StatusBadge value={record.status} />
                    {record.is_holiday && <IconifyIcon icon="solar:calendar-broken" className="text-warning ms-2 align-middle" title="Holiday" />}
                    {record.is_weekend && <IconifyIcon icon="solar:moon-broken" className="text-secondary ms-2 align-middle" title="Weekend" />}
                  </td>
                  <td className="pe-3 text-secondary">
                    {record.notes && record.notes.length > 30 ? (
                      <div>
                        <small className="text-muted">{record.notes.substring(0, 30)}...</small>
                        <Button
                          variant="link"
                          size="sm"
                          className="p-0 ms-2 text-decoration-none fw-medium text-primary d-inline-flex align-items-center gap-0.5"
                          onClick={() => onNotesView?.(record.notes)}
                        >
                          <IconifyIcon icon="solar:document-text-broken" className="fs-12" />
                          <small>View More</small>
                        </Button>
                      </div>
                    ) : (
                      <small className="text-muted">{record.notes || 'No notes'}</small>
                    )}
                  </td>
                </tr>
              ))}
              {(!records || records.length === 0) && (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-muted">
                    No attendance details found for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      </CardBody>
    </Card>
  )
}

export default DetailedAttendanceTable

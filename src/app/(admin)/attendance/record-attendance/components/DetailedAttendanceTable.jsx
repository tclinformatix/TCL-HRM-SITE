'use client'

import React from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import { useDetailedAttendanceTableConfig } from '../hooks/useDetailedAttendanceTableConfig'

const DetailedAttendanceTable = ({
  reportType,
  dailyAttendance = [],
  detailedAttendance = [],
  onNotesView,
}) => {
  const records = reportType === 'weekly' ? dailyAttendance : detailedAttendance
  const title = reportType === 'weekly' ? 'Daily Attendance Details' : 'Detailed Attendance Details'

  const { columns } = useDetailedAttendanceTableConfig({ onNotesView })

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

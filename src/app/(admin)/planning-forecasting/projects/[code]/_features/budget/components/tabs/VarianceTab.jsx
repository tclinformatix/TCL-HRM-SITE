'use client'

import React from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import TableView from '@/components/table/TableView'
import { useVarianceTableConfig } from '../../hooks/useVarianceTableConfig'

export default function VarianceTab({ variance }) {
  const { columns } = useVarianceTableConfig()

  if (variance.length === 0) {
    return (
      <InfoAlert variant="info" className="mb-0">
        No variance computed yet. Sync actuals on an approved/frozen version to populate planned-vs-actual.
      </InfoAlert>
    )
  }

  return (
    <Card className="border mb-3 shadow-none">
      <CardHeader className="py-2 bg-transparent border-bottom">
        <span className="fw-semibold text-dark fs-13">Variance List</span>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={variance}
          columns={columns}
          showSerial={false}
          rowClassName={(v) => (!v.cost_type && !v.cost_center ? 'fw-bold table-light' : '')}
        />
      </CardBody>
    </Card>
  )
}

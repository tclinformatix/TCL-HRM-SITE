'use client'

import React from 'react'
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
    <TableView
      data={variance}
      columns={columns}
      showSerial={false}
      rowClassName={(v) => (!v.cost_type && !v.cost_center ? 'fw-bold table-light' : '')}
    />
  )
}

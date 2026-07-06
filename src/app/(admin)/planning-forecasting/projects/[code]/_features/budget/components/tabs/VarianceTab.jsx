'use client'

import React from 'react'
import InfoAlert from '@/components/ui/InfoAlert'
import { Table } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'

export default function VarianceTab({ variance }) {
  if (variance.length === 0) {
    return (
      <InfoAlert variant="info" className="mb-0">
        No variance computed yet. Sync actuals on an approved/frozen version to populate planned-vs-actual.
      </InfoAlert>
    )
  }

  const getRowLabel = (v) => {
    const parts = []
    if (v.cost_center_name) {
      parts.push(v.cost_center_name)
    } else if (v.cost_center) {
      parts.push(typeof v.cost_center === 'object' ? v.cost_center.name : `Cost Center: ${v.cost_center}`)
    }
    if (v.cost_type) {
      parts.push(v.cost_type)
    }
    return parts.length > 0 ? parts.join(' - ') : 'Grand Total'
  }

  return (
    <Table responsive bordered hover className="align-middle mb-0">
      <thead className="bg-light-subtle">
        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
          <th>Cost Category</th>
          <th className="text-end">Planned</th>
          <th className="text-end">Committed</th>
          <th className="text-end">Actual</th>
          <th className="text-end">Variance</th>
          <th className="text-end">%</th>
        </tr>
      </thead>
      <tbody>
        {variance.map((v) => {
          const isTotal = !v.cost_type && !v.cost_center
          return (
            <tr key={v.id} className={isTotal ? 'fw-bold table-light' : ''}>
              <td className="text-capitalize">{getRowLabel(v)}</td>
              <td className="text-end">{formatAmount(v.planned_base || 0)}</td>
              <td className="text-end">{formatAmount(v.committed_base || 0)}</td>
              <td className="text-end">{formatAmount(v.actual_base || 0)}</td>
              <td
                className={`text-end fw-semibold ${
                  Number(v.variance_base) < 0 ? 'text-danger' : 'text-success'
                }`}
              >
                {formatAmount(v.variance_base || 0)}
              </td>
              <td className="text-end">
                {v.variance_pct !== null && v.variance_pct !== undefined
                  ? `${parseFloat(v.variance_pct).toFixed(2)}%`
                  : '—'}
              </td>
            </tr>
          )
        })}
      </tbody>
    </Table>
  )
}

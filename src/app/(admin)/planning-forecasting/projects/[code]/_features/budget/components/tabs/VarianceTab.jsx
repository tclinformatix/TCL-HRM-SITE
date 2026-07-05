'use client'

import React from 'react'
import InfoAlert from '@/components/alerts/InfoAlert'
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

  return (
    <Table responsive bordered hover className="align-middle mb-0">
      <thead className="bg-light-subtle">
        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
          <th>Cost Type</th>
          <th className="text-end">Planned</th>
          <th className="text-end">Committed</th>
          <th className="text-end">Actual</th>
          <th className="text-end">Variance</th>
          <th className="text-end">%</th>
        </tr>
      </thead>
      <tbody>
        {variance.map((v) => (
          <tr key={v.id}>
            <td className="text-capitalize">{v.cost_type}</td>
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
            <td className="text-end">{v.variance_pct ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

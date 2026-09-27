import React from 'react'
import KpiStrip from '@/components/planning/KpiStrip'
import { fmtMoney } from '@/components/planning/planningFormat'

const MeasurementStats = ({ progress, rows = [], activeFilters = {} }) => {
  if (!activeFilters.project_code || !progress) return null

  const overall = progress.overall_physical_pct
  const verified = rows.filter((r) => r.status === 'verified' || r.status === 'billed').length
  const unverified = rows.length - verified

  return (
    <KpiStrip
      className="mb-3"
      items={[
        // These three read the physical-EVM endpoint, which counts only verified and
        // billed measurements — unverified work is not earned value. Say so: a "0"
        // beside a table listing a draft measurement otherwise reads as a broken tile.
        {
          key: 'physical',
          label: 'Physical progress',
          value: overall != null ? `${Number(overall).toFixed(1)}%` : '—',
          sub: 'Verified work, against the BOQ',
          icon: 'solar:ruler-broken',
          variant: 'primary',
        },
        {
          key: 'value',
          label: 'Verified value',
          value: fmtMoney(progress.total_earned_value),
          sub: unverified > 0
            ? `Verified work at contract rates · ${unverified} not yet counted`
            : 'Verified work, at contract rates',
          icon: 'solar:wallet-money-broken',
          variant: 'info',
        },
        {
          key: 'lines',
          label: 'BOQ lines',
          value: progress.lines?.length ?? '—',
          sub: 'Items with verified measurement',
          icon: 'solar:list-broken',
          variant: 'secondary',
        },
        {
          key: 'verified',
          label: 'Verified',
          value: verified,
          // An unverified measurement cannot be billed, so say how many are
          // still waiting rather than only how many are through.
          sub: unverified > 0 ? `${unverified} awaiting verification` : 'All measurements verified',
          icon: 'solar:check-circle-broken',
          variant: unverified > 0 ? 'warning' : 'success',
        },
      ]}
    />
  )
}

export default MeasurementStats

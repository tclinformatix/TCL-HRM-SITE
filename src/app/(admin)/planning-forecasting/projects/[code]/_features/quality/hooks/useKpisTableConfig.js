'use client'

import React, { useMemo } from 'react'
import {
  defineColumn,
  formatAmount,
  makeDateColumn,
} from '@/core'

export const useKpisTableConfig = () => {
  const columns = useMemo(
    () => [
      makeDateColumn({
        key: 'as_of_date',
        label: 'As of',
        align: 'center',
        tone: 'default',
      }),
      defineColumn({
        key: 'defect_density',
        label: 'Defect Density',
        align: 'center',
        render: (val) => <span className="font-monospace">{val ? `${val} / KLOC` : '—'}</span>,
      }),
      defineColumn({
        key: 'first_pass_yield',
        label: 'First Pass Yield',
        align: 'center',
        render: (val) => <span className="font-monospace">{val ? `${val}%` : '—'}</span>,
      }),
      defineColumn({
        key: 'rework_pct',
        label: 'Rework Rate',
        align: 'center',
        render: (val) => <span className="font-monospace">{val ? `${val}%` : '—'}</span>,
      }),
      defineColumn({
        key: 'inspection_pass_rate',
        label: 'Inspection Pass',
        align: 'center',
        render: (val) => <span className="font-monospace">{val ? `${val}%` : '—'}</span>,
      }),
      defineColumn({
        key: 'ncr_closure_rate',
        label: 'NCR / CAPA Closure',
        align: 'center',
        render: (_, row) => (
          <span className="font-monospace">
            {row.ncr_closure_rate != null || row.capa_closure_rate != null
              ? `${row.ncr_closure_rate || '0.00'}% / ${row.capa_closure_rate || '0.00'}%`
              : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'open_defects',
        label: 'Defects (Crit) / NCRs',
        align: 'center',
        render: (_, row) => (
          <span className="font-monospace">
            {row.open_defects ?? 0} ({row.critical_defects ?? 0}) / {row.ncr_count ?? 0}
          </span>
        ),
      }),
      defineColumn({
        key: 'cost_of_nonconformance',
        label: 'CoNC',
        align: 'end',
        render: (val) => (
          <span className="font-monospace text-danger fw-semibold">
            {val != null ? formatAmount(val) : '—'}
          </span>
        ),
      }),
    ],
    []
  )

  const actions = useMemo(() => [], [])

  return { columns, actions }
}

export default useKpisTableConfig

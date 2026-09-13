'use client'

import { useState } from 'react'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { money } from './payrollAnalytics'

/**
 * What is wrong with payroll right now, worst first.
 *
 * Five checks, each naming something a person can go and fix today: postings ERP
 * rejected, runs that have stopped moving, salaries past their payment date,
 * people whose deductions consumed their whole salary, and employees with no
 * record at all.
 *
 * The chips SELECT rather than navigate, which is what `AlertsPanel` was built
 * for. Merging every group's rows into one flat list was the obvious first version
 * and it was unreadable: a rejected ledger posting and an employee with no record
 * sat next to each other with nothing saying which was which. The groups already
 * arrive worst-first from the provider, so the default selection is the most
 * severe one — and that ordering is the provider's, not a second opinion formed
 * here that could disagree with the insight panel above.
 */

const SEVERITY_ICON = {
  danger: 'solar:danger-triangle-broken',
  warning: 'solar:clock-circle-broken',
}

const ExceptionsBand = ({ exceptions }) => {
  const [selected, setSelected] = useState(null)
  const { value: data } = useLastGood(exceptions.data)

  const groups = data?.groups || []
  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = groups.map((group) => ({
    key: group.key,
    icon: SEVERITY_ICON[group.severity] || 'solar:info-circle-broken',
    label: group.label,
    value: fmtInt(group.count),
    variant: group.severity || 'warning',
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  }))

  const rows = (active?.rows || []).map((row, index) => ({
    key: `${active.key}-${row.id ?? index}`,
    title: row.title,
    subtitle: row.subtitle,
    badge: row.amount ? money(row.amount) : undefined,
    badgeVariant: active.severity,
    note: row.note,
    noteVariant: active.severity === 'danger' ? 'danger' : 'warning',
  }))

  return (
    <WidgetBoundary
      status={exceptions.status === 'loading' && data ? 'ready' : exceptions.status}
      error={exceptions.error}
      minHeight={200}
      onRetry={exceptions.refetch}>
      <AlertsPanel
        title="Payroll exceptions"
        icon="solar:shield-warning-broken"
        chips={chips}
        rows={rows}
        rowsLabel={active ? active.label : 'Needs a decision'}
        note={active?.why || null}
        emptyText="Nothing outstanding: every posting landed and every approved salary is paid."
      />
    </WidgetBoundary>
  )
}

export default ExceptionsBand

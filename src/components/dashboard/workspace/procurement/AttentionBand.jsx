'use client'

import { useMemo, useState } from 'react'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './procurementAnalytics'
import { groupIcon } from './procurementVisuals'
import { attentionRowLink } from './procurementLinks'

/**
 * What is stuck, whoever it is stuck on -- with every document one click away.
 *
 * Collapsed by default and last on the page: it is a work list, and the insight
 * panel at the top already promotes its most urgent group. Rows now open the
 * purchase order, receipt or raise they name.
 */
const AttentionBand = ({ query, widget, exportFilters, companyId }) => {
  const { value: data } = useLastGood(query.data)
  const [selected, setSelected] = useState(null)
  const groups = data?.groups || []
  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = useMemo(() => groups.map((group) => ({
    key: group.key,
    icon: groupIcon(group.key),
    label: group.label,
    value: fmtInt(group.count),
    variant: group.severity || 'warning',
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  })), [groups, active])

  const rows = useMemo(() => (active?.rows || []).map((row, index) => ({
    key: `${active.key}-${row.id ?? index}`,
    title: row.title,
    subtitle: row.subtitle,
    note: row.note,
    noteVariant: active.severity === 'danger' ? 'danger' : 'warning',
    href: attentionRowLink(active.key, row.id, companyId),
  })), [active, companyId])

  const overdueValue = amount(groups.find((group) => group.key === 'deliveries_overdue')?.value)

  return (
    <CollapsibleDashboardSection
      title="Waiting on somebody"
      subtitle={data
        ? `${fmtInt(data.total || 0)} items across ${groups.length} checks${overdueValue ? ` · ${fmtCompact(overdueValue)} of late goods` : ''}`
        : 'Late deliveries, stalled orders and unrecorded receipts'}
      icon="solar:clock-circle-broken"
      iconVariant={groups.some((group) => group.severity === 'danger') ? 'danger' : 'warning'}
      storageKey="procurement-attention"
      defaultOpen={false}
      headerExtra={<WidgetExports widget={widget} filters={exportFilters} />}>
      <WidgetBoundary status={query.status} error={query.error} minHeight={200} onRetry={query.refetch}>
        <AlertsPanel
          title="Waiting on somebody"
          icon="solar:clock-circle-broken"
          iconVariant="danger"
          chips={chips}
          rows={rows}
          rowsLabel={active ? active.label : 'Waiting'}
          note={active?.why || null}
          emptyText="Nothing overdue, nothing unapproved, every receipt recorded."
        />
      </WidgetBoundary>
    </CollapsibleDashboardSection>
  )
}

export default AttentionBand

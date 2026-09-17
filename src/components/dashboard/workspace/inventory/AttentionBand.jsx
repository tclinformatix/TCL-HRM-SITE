'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './inventoryAnalytics'
import { attentionRowLink } from './inventoryLinks'
import { groupIcon } from './inventoryVisuals'

/**
 * What is wrong with the stock -- idle, held, short, expiring -- and the checks
 * that could not run at all.
 *
 * Collapsed by default and last on the page, as on Procurement: it is a work
 * list, and the insight panel at the top already promotes its most urgent group.
 *
 * The second list is why this is more than an `AlertsPanel`: a check with no
 * input (no minimum levels set, nothing batch-tracked) is neither a warning nor
 * an all-clear, so it is shown greyed, with the reason and the setting that
 * would switch it on, rather than as a confident zero.
 */
const AttentionBand = ({ query, widget, exportFilters, companyId }) => {
  const { value: data } = useLastGood(query.data)
  const [selected, setSelected] = useState(null)
  const groups = data?.groups || []
  const unavailable = data?.unavailable || []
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
    href: attentionRowLink(row, companyId),
  })), [active, companyId])

  const deadValue = amount(groups.find((group) => group.key === 'stock_idle_dead')?.value)

  return (
    <CollapsibleDashboardSection
      title="What needs doing with the stock"
      subtitle={data
        ? `${fmtInt(data.total || 0)} items across ${groups.length} checks${deadValue ? ` · ${fmtCompact(deadValue)} not moved in 180 days` : ''}`
        : 'Idle stock, shortfalls, expiry and held stock'}
      icon="solar:clipboard-check-broken"
      iconVariant={groups.some((group) => group.severity === 'danger') ? 'danger' : 'warning'}
      storageKey="inventory-attention"
      defaultOpen={false}
      headerExtra={<WidgetExports widget={widget} filters={exportFilters} />}>
      <WidgetBoundary status={query.status} error={query.error} minHeight={200} onRetry={query.refetch}>
        <>
          <AlertsPanel
            title="What needs doing"
            icon="solar:clipboard-check-broken"
            iconVariant="danger"
            chips={chips}
            rows={rows}
            rowsLabel={active ? active.label : 'Waiting'}
            note={active?.why || null}
            emptyText="Nothing idle, nothing held, nothing short."
          />

          {unavailable.length > 0 && (
            <Card className="mt-2 mb-0 border-0 bg-body-tertiary">
              <CardBody className="py-2 px-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:eye-closed-broken" className="text-secondary fs-16" />
                  <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.76rem' }}>
                    Checks that could not run
                  </span>
                </div>
                {unavailable.map((entry) => (
                  <div key={entry.key} className="mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <Badge bg="secondary-subtle" text="secondary-emphasis">not assessed</Badge>
                      <span style={{ fontSize: '0.78rem' }}>{entry.label}</span>
                    </div>
                    <div className="text-body-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                      {entry.reason}
                      {entry.fix && <span className="d-block fst-italic mt-1">{entry.fix}</span>}
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </>
      </WidgetBoundary>
    </CollapsibleDashboardSection>
  )
}

export default AttentionBand

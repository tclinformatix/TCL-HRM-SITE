'use client'

import { useMemo, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { alertIcon, severityRank, severityVariant } from './financeVisuals'
import { VOUCHER_ROW_GROUPS, alertLink, voucherLink } from './financeLinks'

/**
 * Everything on this page that wants somebody's attention.
 *
 * Eleven derived signals from `finance.alerts` -- an unbalanced ledger, a
 * forecast that goes negative, an unposted backlog, payables past ninety days,
 * GR-IR that has not cleared, gaps in the voucher numbering, a spike in
 * reversals, unmatched bank lines, periods left open past their end date, cash
 * concentrated in one account, and setup the ledger is waiting on.
 *
 * ## Rendered with `AlertsPanel`, not a bespoke list
 *
 * The chips-over-rows shape is exactly what the kit's `AlertsPanel` does, and
 * it is what the inventory and loan dashboards already use -- so a reader who
 * has seen one of those knows how this behaves without being taught. Clicking a
 * chip selects its group rather than navigating.
 *
 * ## Severity ordering
 *
 * The backend already sorts by severity, and this sorts again rather than
 * trusting it. Not defensiveness about the server: `useLastGood` can be showing
 * a payload from a previous manifest, and a single critical finding rendered as
 * the seventh chip is the one thing this panel must never do.
 *
 * ## Where a row goes
 *
 * Only two groups have rows keyed on a journal entry, and only those rows link
 * to a voucher -- see `VOUCHER_ROW_GROUPS`. Every other group links to the page
 * that fixes it, resolved from the group's semantic `action` hint rather than
 * from a URL the backend guessed.
 *
 * ## `not_computed` is shown
 *
 * A check that failed to run is reported by name. Silence on a risk panel reads
 * as "all clear", so a signal that could not be evaluated has to say so -- the
 * alternative is a false negative that looks exactly like good news.
 */
const RiskBand = ({ finance, widget, exportFilters, companyId }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = finance.alerts
  const { value } = useLastGood(data)

  const groups = useMemo(() => {
    const rows = value?.groups || []
    return [...rows].sort(
      (a, b) => severityRank(a.severity) - severityRank(b.severity)
        || (b.count || 0) - (a.count || 0),
    )
  }, [value])

  const active = groups.find((group) => group.key === selected) || groups[0]
  const notComputed = value?.not_computed || []

  const chips = groups.map((group) => ({
    key: group.key,
    icon: alertIcon(group.key),
    label: group.label,
    value: fmtInt(group.count),
    variant: severityVariant(group.severity),
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  }))

  const groupHref = active ? alertLink(active.action, companyId) : undefined

  const rows = (active?.rows || []).map((row, index) => ({
    key: `${active.key}-${row.id ?? index}`,
    title: row.title,
    subtitle: row.subtitle,
    note: row.note,
    noteVariant: severityVariant(active.severity),
    // The voucher itself when the row names one; otherwise the page that fixes
    // the finding, which is still better than a dead row.
    href: (VOUCHER_ROW_GROUPS.has(active.key) && row.id)
      ? voucherLink(row.id)
      : groupHref,
  }))

  return (
    <div className="h-100 d-flex flex-column">
      <div className="d-flex justify-content-end mb-1">
        <WidgetExports widget={widget} filters={exportFilters} />
      </div>
      {/* `flex-grow-1` on the boundary and on the panel wrapper inside it, so
          `AlertsPanel`'s own `h-100` resolves against the whole column rather
          than against its natural height. Without the chain the panel stopped
          60px short of the ledger card beside it. */}
      <WidgetBoundary status={status} error={error} minHeight={260} onRetry={refetch}>
        <div className="d-flex flex-column flex-grow-1">
          <AlertsPanel
            className="mb-0"
            title="Risk & compliance"
            icon="solar:shield-warning-broken"
            iconVariant="warning"
            chips={chips}
            rows={rows}
            rowsLabel={active ? active.label : 'Findings'}
            note={active?.why || null}
            emptyText="Eleven checks ran and none of them found anything."
          />

          {notComputed.length > 0 && (
            <div className="d-flex gap-2 mt-2 p-2 rounded-3 border border-secondary-subtle bg-body-secondary"
                 style={{ fontSize: '0.7rem', lineHeight: 1.45 }}>
              <IconifyIcon icon="solar:question-circle-broken"
                           className="text-secondary-emphasis flex-shrink-0 mt-1"
                           style={{ width: 14, height: 14 }} />
              <div>
                <span className="fw-semibold">
                  {notComputed.length} check{notComputed.length > 1 ? 's' : ''} could
                  not be run.{' '}
                </span>
                <span className="text-body-secondary">
                  Their silence above is not a clean result. Affected:{' '}
                  {notComputed.map((row) => row.key.replace(/_/g, ' ')).join(', ')}.
                </span>
              </div>
            </div>
          )}
        </div>
      </WidgetBoundary>
    </div>
  )
}

export default RiskBand

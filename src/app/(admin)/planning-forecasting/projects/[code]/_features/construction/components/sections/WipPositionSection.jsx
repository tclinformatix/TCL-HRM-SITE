'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import KpiStrip from '@/components/planning/KpiStrip'
import { fmtMoney } from '@/components/planning/planningFormat'

/**
 * Work-in-progress position: cost incurred against value billed.
 *
 * Under/over-billing is the number that matters and it is a difference, so the
 * two figures it comes from sit beside it in one strip rather than in four
 * separate cards — four boxes of "0.000" was mostly whitespace.
 */
const WipPositionSection = ({ wip, projectCode }) => {
  if (!wip) return null

  const net = Number(wip.over_under_billed) || 0
  const pct = wip.percent_complete != null ? Number(wip.percent_complete) : null
  const costs = Number(wip.total_costs_to_date) || 0
  const billed = Number(wip.amount_billed_to_date) || 0

  return (
    <>
      <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:wallet-money-broken" className="text-primary" />
        WIP Position
      </h6>
      <KpiStrip
        items={[
          {
            key: 'pct',
            label: 'Complete',
            value: pct != null ? `${pct.toFixed(1)}%` : '—',
            sub: 'Percentage of completion',
            icon: 'solar:chart-2-broken',
            variant: 'primary',
          },
          {
            key: 'costs',
            label: 'Costs to date',
            value: fmtMoney(costs),
            sub: 'Incurred on the contract',
            icon: 'solar:import-broken',
            variant: 'info',
          },
          {
            key: 'billed',
            label: 'Billed to date',
            value: fmtMoney(billed),
            sub: 'Certified to the client',
            icon: 'solar:bill-check-broken',
            variant: 'secondary',
          },
          {
            key: 'net',
            label: net >= 0 ? 'Underbilled' : 'Overbilled',
            value: fmtMoney(Math.abs(net)),
            // Naming the direction beats a sign nobody reads: underbilled is
            // work done and not yet invoiced, which is cash sitting on site.
            sub: net >= 0 ? 'Earned but not yet invoiced' : 'Invoiced ahead of work done',
            icon: 'solar:scale-broken',
            variant: net >= 0 ? 'success' : 'danger',
          },
        ]}
      />
      {wip.gl_reconciliation?.last_run_no && (
        <div className="text-muted small mt-2">
          Reconciled against POC run {wip.gl_reconciliation.last_run_no}.
        </div>
      )}
    </>
  )
}

export default WipPositionSection

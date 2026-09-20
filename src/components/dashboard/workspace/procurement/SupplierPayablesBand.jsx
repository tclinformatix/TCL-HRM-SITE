'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RateBar from '@/components/dashboard/RateBar'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './procurementAnalytics'
import { AGEING_COLORS } from './procurementVisuals'
import { reportLink, vendorBillsLink, vendorLink } from './procurementLinks'

const money = (value) => (value === null ? '—' : fmtCompact(value))

const Chip = ({ href, tone, icon, label, value }) => (
  <Link href={href} className={`text-decoration-none d-flex align-items-center gap-2 px-2 py-1 rounded-3 border border-${tone}-subtle bg-${tone}-subtle flex-grow-1`}
        style={{ minWidth: 0 }}>
    <IconifyIcon icon={icon} className={`text-${tone} flex-shrink-0`} />
    <span className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>{label}</span>
    <span className={`fw-bold text-${tone}-emphasis ms-auto flex-shrink-0`} style={{ fontSize: '0.8rem' }}>{value}</span>
  </Link>
)

/**
 * What each supplier is owed, and what is about to be.
 *
 * The ageing is the vendor-outstanding report's (see the endpoint), so the bar
 * and the PDF from the Export menu cannot disagree. Every supplier row offers
 * the two things a reader does next: open that supplier's posted bills, or --
 * holding `payment-management:create` -- start a payment right here.
 */
const SupplierPayablesBand = ({ query, widget, exportFilters, companyId, canPay, onAction }) => {
  const { value: data } = useLastGood(query.data)
  const bills = data?.bills || {}
  const suppliers = data?.suppliers || []

  const segments = useMemo(() => (data?.ap?.by_bucket || []).map((row) => ({
    key: row.key,
    label: row.label,
    value: amount(row.value) ?? 0,
    color: AGEING_COLORS[row.key],
    href: reportLink(companyId, 'vendor-outstanding'),
  })), [data, companyId])

  return (
    <Card className="h-100 mb-0">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Supplier pending bills</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              As at {data?.as_of || 'today'} · aged from invoice date
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        <WidgetBoundary bare minHeight={200} status={query.status} error={query.error} onRetry={query.refetch}
                        isEmpty={query.status === 'ready' && Boolean(data?.needs_company)}
                        emptyMessage="Choose a company"
                        emptyHint="Payables belong to one company's books.">
          <>
            <div className="d-flex gap-2 mb-2 flex-wrap">
              <Chip href={vendorBillsLink(companyId, { status: 'PENDING_APPROVAL' })}
                    tone={bills.pending_approval?.count ? 'warning' : 'secondary'} icon="solar:hourglass-broken"
                    label="Awaiting approval" value={fmtInt(bills.pending_approval?.count || 0)} />
              <Chip href={vendorBillsLink(companyId, { status: 'DRAFT' })}
                    tone="secondary" icon="solar:document-add-broken"
                    label="Drafts" value={fmtInt(bills.draft?.count || 0)} />
              <Chip href={vendorBillsLink(companyId, { matchStatus: 'EXCEPTION' })}
                    tone={bills.match_issues ? 'danger' : 'secondary'} icon="solar:scale-broken"
                    label="Match issues" value={fmtInt(bills.match_issues || 0)} />
            </div>

            <RateBar
              segments={segments}
              totalLabel="Invoiced and unpaid"
              valueFormatter={fmtCompact}
              height={12}
              emptyText="No posted bill is unpaid."
              footer={(
                <div className="d-flex flex-wrap gap-3 mt-1" style={{ fontSize: '0.7rem' }}>
                  <span><span className="text-muted">GR-IR (not yet billed) </span>
                    <span className="fw-semibold">{money(amount(data?.gr_ir_total))}</span></span>
                  <span><span className="text-muted">Suppliers owed </span>
                    <span className="fw-semibold">{fmtInt(data?.supplier_count || 0)}</span></span>
                </div>
              )}
            />

            {suppliers.length > 0 && (
              <div className="mt-2" style={{ maxHeight: 250, overflowY: 'auto' }}>
                {suppliers.map((row) => {
                  const over90 = amount(row.overdue_90)
                  return (
                    <div key={row.id || row.label}
                         className="d-flex align-items-center gap-2 py-1 border-bottom" style={{ fontSize: '0.74rem' }}>
                      <div className="min-w-0 flex-grow-1">
                        {row.id
                          ? <Link href={vendorLink(row.id)} className="fw-semibold text-body text-truncate d-block text-decoration-none" title={row.label}>{row.label}</Link>
                          : <span className="fw-semibold text-truncate d-block">{row.label}</span>}
                        <div className="text-muted text-truncate" style={{ fontSize: '0.64rem' }}>
                          Billed {money(amount(row.ap))} · GR-IR {money(amount(row.gr_ir))}
                          {over90 > 0 && <span className="text-danger-emphasis fw-semibold"> · {money(over90)} 90+d</span>}
                        </div>
                      </div>
                      <span className="fw-bold font-monospace flex-shrink-0">{money(amount(row.total))}</span>
                      {row.id && (
                        <Link href={vendorBillsLink(companyId, { supplier: row.id, status: 'POSTED' })}
                              className="btn btn-sm btn-soft-secondary py-0 px-2 flex-shrink-0" style={{ fontSize: '0.66rem' }}
                              title="This supplier's posted bills">
                          Bills
                        </Link>
                      )}
                      {canPay && amount(row.ap) > 0 && (
                        <button type="button" className="btn btn-sm btn-soft-primary py-0 px-2 flex-shrink-0"
                                style={{ fontSize: '0.66rem' }}
                                onClick={() => onAction({ key: 'create_payment' })}>
                          Pay
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default SupplierPayablesBand

'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ButtonGroup, Card, CardBody, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import { procurementReportApi } from '@/app/(admin)/procurement-management/procurement-reports/utils/procurementReportApi'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './procurementAnalytics'
import { reportLink } from './procurementLinks'

// The PO page's own price-intelligence modal: per-supplier last price and the
// trend over time. Loaded only when a reader opens an item.
const ItemPriceHistoryModal = dynamic(
  () => import('@/app/(admin)/procurement-management/purchase-order/components/ItemPriceHistoryModal'),
  { ssr: false })

/** Any item, through the report hub's own item lookup -- the same gate as this widget. */
const ItemSearch = ({ companyId, onPick }) => {
  const [text, setText] = useState('')
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const term = text.trim()
    if (term.length < 2) { setRows([]); return undefined }
    let live = true
    const timer = setTimeout(async () => {
      try {
        const res = await procurementReportApi.lookup('items', { company_id: companyId }, term)
        if (live) { setRows((res?.results || []).slice(0, 8)); setOpen(true) }
      } catch {
        if (live) setRows([])
      }
    }, 350)
    return () => { live = false; clearTimeout(timer) }
  }, [text, companyId])

  return (
    <div className="position-relative" style={{ width: 190 }}>
      <Form.Control
        size="sm"
        value={text}
        placeholder="Price history of any item…"
        style={{ fontSize: '0.72rem' }}
        onChange={(event) => setText(event.target.value)}
        onFocus={() => rows.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && rows.length > 0 && (
        <div className="dropdown-menu show w-100 shadow-sm" style={{ maxHeight: 240, overflowY: 'auto', zIndex: 1060 }}>
          {rows.map((row) => (
            <button key={row.id} type="button" className="dropdown-item text-truncate"
                    style={{ fontSize: '0.74rem' }} title={row.label}
                    onMouseDown={() => { onPick({ item: row.id, item_name: row.label }); setText(''); setOpen(false) }}>
              {row.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Which items are getting dearer, which cheaper, and what it costs.
 *
 * Ranked by IMPACT -- the price move times this period's quantity -- not by
 * percentage: a 60% rise on tape is not the finding a buyer opened this for
 * when steel is up 5%. Clicking a row opens the PO page's item price history
 * (every supplier's last price and the trend), which is the per-item question
 * this list exists to lead to.
 */
const PriceIntelligenceBand = ({ query, widget, exportFilters, companyId, canViewHistory }) => {
  const { value: data } = useLastGood(query.data)
  const [direction, setDirection] = useState('rising')
  const [item, setItem] = useState(null)

  const rows = useMemo(() => data?.[direction] || [], [data, direction])
  const net = amount(data?.net_impact)

  const open = (row) => setItem({ item: row.item_id, item_name: row.item, current: row.current_price })

  return (
    <Card className="h-100 mb-0" id="procurement-prices">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Price movement</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              {data?.window
                ? `${data.window.from} – ${data.window.to} against ${data.window.baseline_from} onward`
                : 'This period against the stretch before it'}
              {net !== null && net !== 0 && (
                <span className={`ms-1 fw-semibold text-${net > 0 ? 'danger' : 'success'}-emphasis`}>
                  · net {net > 0 ? '+' : '−'}{fmtCompact(Math.abs(net))}
                </span>
              )}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {canViewHistory && <ItemSearch companyId={companyId} onPick={setItem} />}
            <ButtonGroup size="sm">
              {[['rising', 'Rising', 'solar:graph-up-broken'], ['falling', 'Falling', 'solar:graph-down-broken']].map(([key, label, icon]) => (
                <button key={key} type="button" style={{ fontSize: '0.7rem' }}
                        className={`btn btn-sm d-flex align-items-center gap-1 ${direction === key ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setDirection(key)}>
                  <IconifyIcon icon={icon} />{label}
                  <span className="opacity-75">{(data?.[key] || []).length}</span>
                </button>
              ))}
            </ButtonGroup>
            <WidgetExports widget={widget} filters={exportFilters} />
          </div>
        </div>

        <WidgetBoundary bare minHeight={180} status={query.status} error={query.error} onRetry={query.refetch}
                        isEmpty={query.status === 'ready' && !rows.length}
                        emptyMessage={direction === 'rising' ? 'No item got dearer' : 'No item got cheaper'}
                        emptyHint={`${fmtInt(data?.items_compared || 0)} items were bought in both windows.`}>
          <div className="table-responsive">
            <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: '0.74rem' }}>
              <thead>
                <tr className="text-muted" style={{ fontSize: '0.62rem', letterSpacing: '0.04em' }}>
                  <th className="fw-semibold text-uppercase border-0">Item</th>
                  <th className="fw-semibold text-uppercase border-0 text-end">Was → now</th>
                  <th className="fw-semibold text-uppercase border-0 text-end">Change</th>
                  <th className="fw-semibold text-uppercase border-0 text-end d-none d-sm-table-cell">Impact</th>
                  <th className="fw-semibold text-uppercase border-0 text-end d-none d-md-table-cell">Suppliers</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const change = amount(row.change_pct)
                  const tone = change > 0 ? 'danger' : 'success'
                  return (
                    <tr key={row.item_id} role={canViewHistory ? 'button' : undefined}
                        onClick={canViewHistory ? () => open(row) : undefined}
                        title={canViewHistory ? 'Open price history' : undefined}>
                      <td className="text-truncate" style={{ maxWidth: 220 }}>
                        <div className="fw-semibold text-truncate">{row.item}</div>
                        <div className="text-muted text-truncate" style={{ fontSize: '0.64rem' }}>
                          {row.sku}{row.last_bought ? ` · last ${row.last_bought}` : ''}
                        </div>
                      </td>
                      <td className="text-end text-nowrap font-monospace">
                        {fmtCompact(amount(row.baseline_price))} → {fmtCompact(amount(row.current_price))}
                      </td>
                      <td className="text-end text-nowrap">
                        <span className={`badge bg-${tone}-subtle text-${tone}-emphasis`}>
                          {change > 0 ? '+' : ''}{row.change_pct}%
                        </span>
                      </td>
                      <td className={`text-end text-nowrap d-none d-sm-table-cell text-${tone}-emphasis fw-semibold`}>
                        {change > 0 ? '+' : '−'}{fmtCompact(Math.abs(amount(row.impact)))}
                      </td>
                      <td className="text-end d-none d-md-table-cell">{fmtInt(row.supplier_count)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </WidgetBoundary>

        <div className="d-flex justify-content-between align-items-center gap-2 mt-2 flex-wrap" style={{ fontSize: '0.68rem' }}>
          <span className="text-muted">{data?.basis}</span>
          <Link href={reportLink(companyId, 'price-trend')} className="text-decoration-none flex-shrink-0">
            Item rate & price trend report →
          </Link>
        </div>
      </CardBody>

      {item && (
        <ItemPriceHistoryModal
          show
          onHide={() => setItem(null)}
          item={item}
          currentUnitPrice={item.current}
        />
      )}
    </Card>
  )
}

export default PriceIntelligenceBand

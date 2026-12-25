'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtCompact, useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { Avatar, Fact, greetingFor } from '../IdentityBits'
import QuickActions from '../QuickActions'
import ReportsMenu from '../ReportsMenu'
import { CREATE_ACTIONS, PAGE_GROUP_ORDER, PAGE_LINKS } from './inventoryActions'
import { amount } from './inventoryAnalytics'

/** Report paths grouped the way a storekeeper looks for them, by slug. */
const GROUPS = [
  ['Position & valuation', ['stock-on-hand', 'valuation', 'ageing', 'warehouse-distribution']],
  ['Movement', ['stock-summary', 'consumption', 'turnover', 'grn-register', 'qc-register']],
  ['Control', ['reorder', 'dead-stock', 'batch-expiry', 'abc-analysis']],
]
const GROUP_ORDER = GROUPS.map(([name]) => name)
const groupOf = (path) =>
  (GROUPS.find(([, slugs]) => slugs.some((slug) => path.includes(`/${slug}/`))) || ['Other'])[0]

const TIME = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

/**
 * Who is looking, at which stores, and what they can do from here.
 *
 * The Procurement and Finance bars' twin. The right-hand figure is STOCK VALUE
 * -- what is on the shelves in the warehouses this reader may see -- and the
 * warehouse picker sits beside it, because the warehouse is the one filter an
 * inventory reader changes constantly and the shell's scope bar does not draw.
 */
const InventoryHeaderBar = ({
  tab, exportFilters, user, summary, flow, period, refreshing, onRefresh,
  grants, grantsLoading, onAction, companyId, warehouses = [], warehouse, onWarehouse,
}) => {
  const { cardBg, borderColor } = useChartTheme()
  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const person = user?.employee || null
  const value = amount(summary?.position?.value)
  const atRisk = (flow?.cover?.at_risk || 0) + (summary?.shortage?.out || 0)
  const updated = summary?.computed_at ? TIME.format(new Date(summary.computed_at)) : null

  const facts = useMemo(() => ([
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person?.designation },
    { icon: 'solar:buildings-3-broken', label: 'Company', value: person?.company },
    { icon: 'solar:calendar-date-broken', label: 'Period', value: period },
    { icon: 'solar:calendar-mark-broken', label: 'As at', value: summary?.as_of },
  ].filter((fact) => fact.value)), [person, period, summary])

  const title = person?.name || user?.username || 'Inventory'

  return (
    <Card
      className="mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(34,197,94,0.11) 0%, rgba(99,102,241,0.06) 45%, ${cardBg} 100%)`,
        borderColor,
      }}>
      <CardBody className="p-3">
        <Row className="g-3 align-items-center">
          <Col xs={12} xxl={6}>
            <div className="d-flex align-items-center gap-3">
              <Avatar name={person?.name} url={person?.photo_url} size={48} />
              <div className="min-w-0">
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {greeting ? `${greeting},` : ' '}
                </div>
                <div className="fw-bold text-truncate" title={title}
                     style={{ fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(1rem, 2.2vw, 1.22rem)', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                  {title}
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                  <Badge bg="primary-subtle" text="primary-emphasis" style={{ fontSize: '0.64rem' }}>
                    Stock &amp; stores
                  </Badge>
                  {summary && flow && (
                    <Badge bg={atRisk > 0 ? 'danger-subtle' : 'success-subtle'}
                           text={atRisk > 0 ? 'danger-emphasis' : 'success-emphasis'}
                           style={{ fontSize: '0.64rem' }}>
                      {atRisk > 0 ? 'Stock-out risk' : 'No stock-out risk'}
                    </Badge>
                  )}
                  {updated && (
                    <span className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.64rem' }}
                          title="When these figures were computed. Refresh recomputes them.">
                      <IconifyIcon icon="solar:clock-circle-broken" /> Updated {updated}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {facts.length > 0 && (
              <Row className="g-2 mt-1 ps-1">
                {facts.map((fact) => (
                  <Col xs={12} sm={6} xl={3} key={fact.label}>
                    <Fact icon={fact.icon} label={fact.label} value={fact.value} />
                  </Col>
                ))}
              </Row>
            )}
          </Col>

          <Col xs={12} xxl={6}>
            <div className="d-flex align-items-center gap-2 flex-wrap justify-content-xxl-end">
              <div className="d-flex align-items-center gap-2 px-3 py-2 rounded-3 me-auto me-xxl-0"
                   style={{ background: 'rgba(var(--bs-primary-rgb), 0.08)' }}>
                <IconifyIcon icon="solar:box-broken" className="text-primary" style={{ width: 18, height: 18 }} />
                <div className="lh-sm">
                  <div className="fw-bold text-primary-emphasis" style={{ fontSize: '0.95rem' }}>
                    {value === null ? '—' : fmtCompact(value)}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.64rem' }}>stock value</div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 flex-shrink-0 flex-wrap">
                {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
                <div style={{ minWidth: 150, maxWidth: 200 }}>
                  <GlobalDropdown
                    options={warehouses.map((row) => ({ value: String(row.id), label: row.name }))}
                    value={warehouse || null}
                    onChange={(val) => onWarehouse(val ?? '')}
                    placeholder="All my warehouses"
                    aria-label="Warehouse"
                    showLabel={false}
                    isClearable
                    searchable={warehouses.length > 6}
                    size="sm"
                  />
                </div>
                <QuickActions
                  createActions={CREATE_ACTIONS}
                  pageLinks={PAGE_LINKS}
                  groupOrder={PAGE_GROUP_ORDER}
                  grants={grants}
                  loading={grantsLoading}
                  onAction={onAction}
                  companyId={companyId}
                />
                <ReportsMenu
                  tab={tab}
                  filters={exportFilters}
                  groupOf={groupOf}
                  groupOrder={GROUP_ORDER}
                  caption="Generated by the inventory report hub for the same company, warehouse and period as this page."
                />
                <button type="button" className="btn btn-sm btn-outline-secondary d-flex align-items-center"
                        title="Recompute every figure on this page, bypassing the server's cache"
                        aria-label="Refresh"
                        onClick={onRefresh}>
                  <IconifyIcon icon="solar:refresh-broken" />
                </button>
              </div>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default InventoryHeaderBar

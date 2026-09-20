'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtCompact, useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { Avatar, Fact, greetingFor } from '../IdentityBits'
import ReportsMenu from '../ReportsMenu'
import ProcurementQuickActions from './ProcurementQuickActions'
import { amount } from './procurementAnalytics'

/** Report paths grouped the way a buyer looks for them, by slug. */
const GROUPS = [
  ['Purchasing', ['commitment', 'po-status', 'requisition-pipeline', 'spend-analysis']],
  ['Suppliers & prices', ['vendor-performance', 'vendor-outstanding', 'price-variance']],
  ['Receiving & matching', ['open-deliveries', 'gr-ir-reconciliation']],
]
const GROUP_ORDER = GROUPS.map(([name]) => name)
const groupOf = (path) =>
  (GROUPS.find(([, slugs]) => slugs.some((slug) => path.includes(`/${slug}/`))) || ['Other'])[0]

/**
 * Who is looking, at which purchase book, and what they can do from here.
 *
 * The Finance and HR bars' twin, so moving between the analytics pages needs no
 * relearning. The right-hand figure is OPEN COMMITMENT -- ordered and not yet
 * billed -- because that is the one number a buyer wants before reading
 * anything: how much the company has promised suppliers that has not yet
 * arrived as an invoice.
 */
const ProcurementHeaderBar = ({
  tab, exportFilters, user, summary, period, refreshing, onRefresh,
  grants, grantsLoading, onAction, companyId,
}) => {
  const { cardBg, borderColor } = useChartTheme()
  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const person = user?.employee || null
  const open = amount(summary?.flow?.open_commitment)
  const reconciles = summary?.payables?.reconciles

  const facts = useMemo(() => ([
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person?.designation },
    { icon: 'solar:buildings-3-broken', label: 'Company', value: person?.company },
    { icon: 'solar:calendar-date-broken', label: 'Period', value: period },
    { icon: 'solar:calendar-mark-broken', label: 'As at', value: summary?.as_of },
  ].filter((fact) => fact.value)), [person, period, summary])

  const title = person?.name || user?.username || 'Procurement'

  return (
    <Card
      className="mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(6,182,212,0.06) 45%, ${cardBg} 100%)`,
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
                    Purchase-to-pay
                  </Badge>
                  {reconciles !== undefined && (
                    <Badge bg={reconciles ? 'success-subtle' : 'danger-subtle'}
                           text={reconciles ? 'success-emphasis' : 'danger-emphasis'}
                           style={{ fontSize: '0.64rem' }}>
                      {reconciles ? 'Every receipt recorded' : 'Receipts missing payables'}
                    </Badge>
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
                <IconifyIcon icon="solar:hand-money-broken" className="text-primary" style={{ width: 18, height: 18 }} />
                <div className="lh-sm">
                  <div className="fw-bold text-primary-emphasis" style={{ fontSize: '0.95rem' }}>
                    {open === null ? '—' : fmtCompact(open)}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.64rem' }}>open commitment</div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 flex-shrink-0 flex-wrap">
                {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
                <ProcurementQuickActions grants={grants} loading={grantsLoading}
                                         onAction={onAction} companyId={companyId} />
                <ReportsMenu
                  tab={tab}
                  filters={exportFilters}
                  groupOf={groupOf}
                  groupOrder={GROUP_ORDER}
                  caption="Generated by the procurement report hub for the same company and period as this page."
                />
                <button type="button" className="btn btn-sm btn-outline-secondary d-flex align-items-center"
                        title="Recompute every figure on this page, bypassing the server's cache"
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

export default ProcurementHeaderBar

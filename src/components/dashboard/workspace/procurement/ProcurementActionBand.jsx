'use client'

import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import ApprovalCenterPanel from '../ApprovalCenterPanel'
import WidgetBoundary from '../WidgetBoundary'
import { canDo } from './procurementActions'
import { ageTone, groupIcon } from './procurementVisuals'
import { routeLink } from './procurementLinks'

/**
 * Procurement groups only. Module scope so its identity is stable -- it is a
 * `useMemo` dependency inside the panel. ERP's approval service labels purchase
 * orders, vendor bills, debit notes and comparative statements `Procurement`.
 */
const ERP_ONLY = ['erp']
const procurementGroups = (group) => group.module === 'Procurement'

const ACTION_LABELS = {
  create_po: 'Create PO',
  create_cs: 'Compare',
  create_grn: 'Receive',
  create_bill: 'Bill',
  create_payment: 'Pay',
}

/**
 * Everything waiting on this person, and the button that clears it.
 *
 * Left: the approval centre, filtered to procurement documents, approving and
 * rejecting in place through each module's own endpoints (see
 * `ApprovalCenterPanel`). Right: the work queue -- documents the caller holds
 * the grant to move forward, each row a link to the filtered list and, where a
 * create step exists, a button that opens that module's modal here.
 */
const ProcurementActionBand = ({ approvals, filters, query, companyId, grants, onAction }) => {
  const { value: work } = useLastGood(query?.data)
  const groups = work?.groups || []

  if (!approvals && !query) return null

  return (
    <Row className="g-3 mb-3">
      {approvals && (
        <Col xs={12} xl={query ? 7 : 12}>
          <ApprovalCenterPanel
            approvals={approvals}
            filters={filters}
            allowActions
            services={ERP_ONLY}
            groupFilter={procurementGroups}
            title="Procurement approvals"
          />
        </Col>
      )}

      {query && (
        <Col xs={12} xl={approvals ? 5 : 12}>
          <Card className="h-100 mb-0">
            <CardBody className="p-0 d-flex flex-column">
              <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
                <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-primary fs-18" />
                <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Your work</span>
                {work?.total > 0 && (
                  <Badge bg="primary-subtle" text="primary-emphasis" style={{ fontSize: '0.64rem' }}>
                    {fmtInt(work.total)}
                  </Badge>
                )}
                <span className="text-muted d-none d-sm-inline ms-auto" style={{ fontSize: '0.66rem' }}>
                  steps you can take
                </span>
              </div>

              <WidgetBoundary bare minHeight={160} status={query.status} error={query.error}
                              onRetry={query.refetch}
                              isEmpty={query.status === 'ready' && !groups.length}
                              emptyMessage="Nothing waiting on you"
                              emptyHint="No drafts, no receipts to bill, no bills to pay.">
                <div className="p-2 d-flex flex-column gap-2" style={{ maxHeight: 380, overflowY: 'auto' }}>
                  {groups.map((group) => {
                    const href = routeLink(group.route, group.params, companyId)
                    const tone = ageTone(group.oldest_days)
                    const actionable = group.action && canDo(grants, group.action)
                    return (
                      <div key={group.key} className="d-flex align-items-center gap-2 p-2 rounded-3 border"
                           title={group.why}>
                        <span className="d-flex align-items-center justify-content-center rounded-2 flex-shrink-0 bg-primary-subtle"
                              style={{ width: 30, height: 30 }}>
                          <IconifyIcon icon={groupIcon(group.key)} className="text-primary" />
                        </span>
                        <div className="min-w-0 flex-grow-1">
                          {href
                            ? <Link href={href} className="fw-semibold text-body text-decoration-none text-truncate d-block" style={{ fontSize: '0.78rem' }}>{group.label}</Link>
                            : <span className="fw-semibold text-truncate d-block" style={{ fontSize: '0.78rem' }}>{group.label}</span>}
                          <div className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>
                            {group.oldest_days != null && (
                              <span className={`text-${tone}-emphasis`}>oldest {fmtInt(group.oldest_days)}d · </span>
                            )}
                            {group.why}
                          </div>
                        </div>
                        <span className="fw-bold flex-shrink-0" style={{ fontSize: '1.05rem' }}>{fmtInt(group.count)}</span>
                        {actionable && (
                          <button type="button" className="btn btn-sm btn-soft-primary py-0 px-2 flex-shrink-0"
                                  style={{ fontSize: '0.68rem' }}
                                  onClick={() => onAction({ key: group.action })}>
                            {ACTION_LABELS[group.action] || 'Start'}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}
    </Row>
  )
}

export default ProcurementActionBand

'use client'

import Link from 'next/link'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import ApprovalCenterPanel from '../ApprovalCenterPanel'

/**
 * The workforce decisions waiting on this person, and the queues HR clears.
 *
 * ## Workforce workflows only
 *
 * The panel is filtered to HRM's own workflows — leave, encashment, investment
 * declarations, location transfers, salary increments, terminations — plus
 * ERP's `HR` module, which is the signatory bridge's set: **attendance
 * regularizations**, payroll runs, loans and salary advances.
 *
 * What is excluded is the rest of ERP: purchase orders, requisitions, journal
 * entries, goods receipts, stock transfers. Those are real approvals and they
 * belong on the Employee Workspace, where "everything waiting on me" is the
 * question being asked; here they buried the leave queue this page exists to
 * clear. Regularizations are kept precisely because dropping ERP wholesale
 * would have taken them with it, and approving one from here is a stated
 * requirement of this page.
 *
 * ## Approving here is a launcher, not a second implementation
 *
 * Each row arrives carrying its owning module's own approve and reject
 * endpoints, and `runApprovalAction` posts to those — so the layer walk, the
 * "is it your turn" check and the transaction all still happen where the record
 * lives. This page cannot disagree with the module about who may approve what,
 * which is the only way inline approval is safe across six approval engines
 * with six different sets of guards.
 *
 * A workflow whose decision needs more than a comment — salary increment takes a
 * recommended structure, designation and location — arrives with
 * `requires_form`, and those rows offer a link instead of a button rather than
 * posting an approval that silently discards the recommendation.
 *
 * ## The side rail
 *
 * Counts and destinations, not a queue. The panel beside it lists what is
 * actionable BY YOU; these are the module totals, which include items waiting on
 * somebody else. Attendance regularization is here rather than in the panel
 * because its approvals live in ERP behind the signatory bridge — this page does
 * not read that queue, so it links to it instead of implying a count it does not
 * have.
 */

/**
 * Which approval groups belong on a workforce dashboard.
 *
 * Everything HRM owns — leave, encashment, investments, transfers, increments,
 * terminations — plus ERP's `HR` module and nothing else. That module is the
 * signatory bridge's own set: attendance regularizations, payroll runs, loans
 * and salary advances, all of which are `HRMTaskSnapshot` rows whose approvals
 * happen to be stored on the ERP side.
 *
 * Keeping it is what makes "regularize attendance without leaving the dashboard"
 * work at all. Dropping the rest of ERP is what stops purchase orders, journal
 * entries and stock transfers burying the leave queue.
 *
 * Both constants live at module scope so their identity is stable across
 * renders — `groupFilter` is a `useMemo` dependency inside the panel.
 */
const HR_SERVICES = ['hrm', 'erp']
const hrGroupsOnly = (group) => group.service === 'hrm' || group.module === 'HR'

const QueueCount = ({ icon, variant, label, value, sub, href }) => (
  <Link href={href} className="text-decoration-none">
    <div className={`d-flex align-items-center gap-3 p-2 rounded-3 bg-${variant}-subtle border border-${variant}-subtle`}>
      <IconifyIcon icon={icon} className={`text-${variant} flex-shrink-0`} style={{ width: 20, height: 20 }} />
      <div className="min-w-0 flex-grow-1">
        <div className={`fw-semibold text-${variant}-emphasis`} style={{ fontSize: '0.8rem' }}>
          {label}
        </div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>{sub}</div>
      </div>
      <span className={`fw-bold text-${variant}-emphasis flex-shrink-0`} style={{ fontSize: '1.15rem' }}>
        {value ?? '—'}
      </span>
    </div>
  </Link>
)

const ActionCenterBand = ({ approvals, filters, leave, dataQuality }) => {
  const { value: leaveData } = useLastGood(leave?.data)
  const { value: qualityData } = useLastGood(dataQuality?.data)

  const scheduleGap = (qualityData?.issues || [])
    .find((issue) => issue.key === 'no_work_schedule')

  // Neither half available: the caller holds no approval-center grant and no
  // leave or data-quality widget. Nothing to draw.
  if (!approvals && !leaveData && !qualityData) return null

  return (
    <Row className="g-3 mb-3">
      {approvals && (
        <Col xs={12} xl={7}>
          <ApprovalCenterPanel
            approvals={approvals}
            filters={filters}
            allowActions
            services={HR_SERVICES}
            groupFilter={hrGroupsOnly}
            title="Leave & people approvals"
          />
        </Col>
      )}

      <Col xs={12} xl={approvals ? 5 : 12}>
        <Card className="h-100 mb-0">
          <CardBody className="p-0 d-flex flex-column">
            <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
              <IconifyIcon icon="solar:inbox-line-broken" className="text-primary fs-18" />
              <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Queues to clear</span>
              <span className="text-muted d-none d-sm-inline ms-auto" style={{ fontSize: '0.66rem' }}>
                module totals, not just yours
              </span>
            </div>

            <div className="p-2 d-flex flex-column gap-2">
              <QueueCount
                icon="solar:suitcase-tag-broken"
                variant={leaveData?.pending_requests ? 'warning' : 'secondary'}
                label="Leave awaiting a decision"
                value={leaveData?.pending_requests}
                sub={leaveData
                  ? `${leaveData.starting_within_7_days} more start within seven days`
                  : 'Requests raised and not yet actioned'}
                href="/leave-management/employee-leave-management"
              />

              <QueueCount
                icon="solar:pen-new-square-broken"
                variant="info"
                label="Attendance regularization"
                // No count, deliberately. The ones actionable BY YOU are in the
                // panel beside this, as an ERP `HR` group; the module page holds
                // every raised request including those waiting on somebody else,
                // and this page never asks for that total. A zero here would be
                // a claim rather than a number.
                value={<IconifyIcon icon="solar:arrow-right-broken" style={{ width: 18, height: 18 }} />}
                sub="Approve yours on the left, or open the full queue"
                href="/attendance/employee-regularization"
              />

              {scheduleGap?.count > 0 && (
                <QueueCount
                  icon="solar:calendar-mark-broken"
                  variant="danger"
                  label="No work schedule"
                  value={scheduleGap.count}
                  sub="Their attendance is not being scored at all"
                  href={scheduleGap.action}
                />
              )}
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default ActionCenterBand

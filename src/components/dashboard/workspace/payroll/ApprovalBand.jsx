'use client'

import Link from 'next/link'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import ApprovalCenterPanel from '../ApprovalCenterPanel'
import { PERIOD_PAGE, RUN_PAGE } from './payrollLinks'
import { compact } from './payrollAnalytics'

/**
 * The payroll decisions waiting on this person.
 *
 * ## It is the Approval Center, filtered — not a second approval implementation
 *
 * A payroll run's approvals do not live in HRM. `PayrollSignatoryApprovalLayer`
 * exists but nothing writes to it any more: runs are registered ERP-bridge tasks,
 * so their approvals are `ERPSignatoryApproval` rows against an `HRMTaskSnapshot`
 * and they reach this panel through ERP's half of the Approval Center. That is
 * documented in `dashboard/approvals/descriptors.py`, which deliberately does NOT
 * register a `payroll_run` workflow for exactly this reason — registering one here
 * as well would double-count every row.
 *
 * So this band asks the panel that already knows how to do it, and filters to the
 * groups that belong on a payroll page. Every row arrives carrying its owning
 * module's own approve and reject endpoints, and `runApprovalAction` posts to
 * those — the layer walk, the "is it your turn" check and the transaction all
 * still happen where the record lives.
 *
 * ## "Only if it is waiting for them" is the server's answer, not this band's
 *
 * The panel lists what is ACTIONABLE BY YOU. ERP's `PendingApprovalQuery.actionable`
 * decides that, per row, using the engine's own `can_be_actioned_by`; a request
 * sitting at a layer above or below the reader is not in the list at all. This band
 * makes no such judgement of its own, and could not: it does not know the layer
 * rules and must not hold a second opinion about them.
 *
 * ## Why the ERP half is kept and the rest of ERP is dropped
 *
 * Dropping ERP wholesale would drop payroll approvals with it, because that is
 * where they are. Keeping all of ERP would bury them under purchase orders, journal
 * entries and stock transfers — real approvals that belong on the Employee
 * Workspace, where "everything waiting on me" is the question being asked. So the
 * filter keeps ERP's `HR` module, which is the signatory bridge's own set.
 *
 * That set is broader than payroll alone: it also carries loans, salary advances
 * and attendance regularizations, all `HRMTaskSnapshot` rows sharing one content
 * type and therefore one group. They cannot be separated client-side without
 * lying about the count — the group's total comes from ERP — so the panel's title
 * names what is actually in it rather than promising payroll and delivering four
 * workflows. Loans and advances are payroll money anyway; a regularization is the
 * odd one out and is a small price for not misreporting the number.
 */

/**
 * Which approval groups belong on a payroll dashboard.
 *
 * Module scope both ways round: ERP's `HR` module is the signatory bridge (payroll
 * runs, loans, advances, regularizations), and HRM's own `Salary Appraisal` is the
 * salary increment queue, which changes what payroll will cost next period and so
 * belongs beside it. Everything else — leave, investments, transfers,
 * terminations — is the HR page's business, and procurement is neither page's.
 *
 * At module scope so its identity is stable across renders: `groupFilter` is a
 * `useMemo` dependency inside the panel, and an inline arrow would re-run the
 * merge on every render.
 */
const PAYROLL_SERVICES = ['hrm', 'erp']
const payrollGroupsOnly = (group) =>
  (group.service === 'erp' && group.module === 'HR')
  || (group.service === 'hrm' && group.module === 'Salary Appraisal')

const Queue = ({ icon, variant, label, value, sub, href }) => (
  <Link href={href} className="text-decoration-none">
    <div className={`d-flex align-items-center gap-3 p-2 rounded-3 bg-${variant}-subtle border border-${variant}-subtle`}>
      <IconifyIcon icon={icon} className={`text-${variant} flex-shrink-0`}
                   style={{ width: 20, height: 20 }} />
      <div className="min-w-0 flex-grow-1">
        <div className={`fw-semibold text-${variant}-emphasis`} style={{ fontSize: '0.8rem' }}>
          {label}
        </div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>{sub}</div>
      </div>
      <span className={`fw-bold text-${variant}-emphasis flex-shrink-0`} style={{ fontSize: '1.1rem' }}>
        {value ?? '—'}
      </span>
    </div>
  </Link>
)

const ApprovalBand = ({ approvals, filters, summary, period }) => {
  const { value: summaryData } = useLastGood(summary?.data)

  // No approval-center grant and no summary to draw a queue from. Nothing to say.
  if (!approvals && !summaryData) return null

  const runs = summaryData?.runs
  // Runs that have been calculated or finalised but not yet approved or paid —
  // the module's own backlog, which includes work waiting on somebody else. The
  // panel beside it is what is waiting on YOU, and the caption says so, because
  // two different numbers under one heading is how a reader stops trusting both.
  const inFlight = (runs?.by_status || [])
    .filter((row) => ['CALCULATED', 'FINALIZED'].includes(row.status))
    .reduce((sum, row) => sum + row.count, 0)

  return (
    <Row className="g-3 mb-3">
      {approvals && (
        <Col xs={12} xl={7}>
          <ApprovalCenterPanel
            approvals={approvals}
            filters={filters}
            allowActions
            services={PAYROLL_SERVICES}
            groupFilter={payrollGroupsOnly}
            title="Payroll approvals awaiting you"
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
              <Queue
                icon="solar:play-circle-broken"
                variant={inFlight ? 'warning' : 'secondary'}
                label="Runs part-way through"
                value={inFlight}
                sub="Calculated or finalised, not yet approved or paid"
                href={RUN_PAGE}
              />

              <Queue
                icon="solar:hand-money-broken"
                variant={summaryData?.disbursement?.unpaid_count ? 'danger' : 'secondary'}
                label="Salaries not yet paid"
                value={summaryData?.disbursement?.unpaid_count}
                sub={summaryData?.disbursement
                  ? `${compact(summaryData.disbursement.unpaid_amount)} outstanding in this period`
                  : 'Approved but not disbursed'}
                href={RUN_PAGE}
              />

              <Queue
                icon="solar:calendar-mark-broken"
                variant="info"
                label="Pay periods"
                // No count, deliberately. This page never asks how many periods
                // are open, and a zero here would be a claim rather than a number.
                value={<IconifyIcon icon="solar:arrow-right-broken" style={{ width: 18, height: 18 }} />}
                sub="Open, close and generate the payroll calendar"
                href={PERIOD_PAGE}
              />
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default ApprovalBand

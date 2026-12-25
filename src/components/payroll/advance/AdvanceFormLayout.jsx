'use client'

import React, { useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice'
import AdvanceHeadroomPanel from './AdvanceHeadroomPanel'
import { AdvanceDetailSlot } from './advanceDetailSlot'

/**
 * The advance create/edit modals' two columns: the form on the left, the limit for the
 * chosen period beside it. Side by side the limit stays in view while the amount is
 * typed, and the modal no longer scrolls past a tall panel to reach Reason. Below `lg`
 * the two stack, form first.
 */
const AdvanceFormLayout = ({ aside, children }) => {
  // Wide content the side card opens (the projected payslip) goes here, across the whole
  // modal: squeezed into the side column its two-sided table is unreadable.
  const [slot, setSlot] = useState(null)
  return (
    <AdvanceDetailSlot.Provider value={slot}>
      <Row className="g-4">
        <Col lg={7}>{children}</Col>
        <Col lg={5}>
          <div className="position-sticky" style={{ top: 0 }}>{aside}</div>
        </Col>
      </Row>
      <div ref={setSlot} />
    </AdvanceDetailSlot.Provider>
  )
}

/**
 * What sits beside the form: nothing chosen yet → a prompt; the period's payroll approved
 * → the early payout route (unless there is nothing left to pay, which the panel explains);
 * otherwise the limit itself.
 */
export const AdvanceLimitAside = ({
  ready,
  prompt,
  headroomState,
  amount,
  periodName,
  approvedPayrollRunId,
  earlyPayoutHref,
  onEarlyPayoutClick,
  subject,
}) => {
  if (approvedPayrollRunId && headroomState.data?.scenario !== 'BLOCKED') {
    const projection = headroomState.data?.projection
    return (
      <EarlyPayoutEligibleNotice
        variant="card"
        periodName={periodName}
        href={earlyPayoutHref}
        onActionClick={onEarlyPayoutClick}
        runName={projection?.payroll_run?.name}
        net={projection?.net}
        outstanding={projection?.outstanding}
        subject={subject}
      />
    )
  }
  if (!ready) {
    return (
      <div className="rounded-3 border border-dashed p-4 text-center text-muted">
        <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-32 text-primary opacity-50 mb-2" />
        <div className="fs-13">{prompt}</div>
      </div>
    )
  }
  return (
    <AdvanceHeadroomPanel
      state={headroomState}
      amount={amount}
      periodName={periodName}
      earlyPayoutHref={earlyPayoutHref}
      onEarlyPayoutClick={onEarlyPayoutClick}
      subject={subject}
    />
  )
}

export default AdvanceFormLayout

'use client'

import React from 'react'
import { Card, CardBody, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CockpitApprovals = () => {
  return (
    <Card className="border shadow-sm mb-3.5 rounded-3">
      <CardBody className="p-3.5">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-warning-subtle text-warning p-1.5 rounded-2 d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:checklist-minimalistic-bold-duotone" className="fs-16" />
            </div>
            <span className="fw-bold fs-14 text-dark">Pending Approvals</span>
          </div>
          <Badge bg="secondary" pill className="bg-opacity-25 text-secondary border border-secondary-subtle px-2 py-1 fs-11">
            0 Pending
          </Badge>
        </div>

        <div className="p-3.5 bg-light bg-opacity-40 rounded-3 border border-dashed border-light-subtle text-center">
          <IconifyIcon icon="solar:shield-check-bold-duotone" className="text-success fs-32 mb-1.5 opacity-75" />
          <p className="fw-semibold text-dark fs-13 mb-1">No Pending Approvals</p>
          <p className="text-muted fs-12 mb-0 lh-sm">
            Pending sign-offs across portfolios will appear here when assigned to you.
          </p>
        </div>
      </CardBody>
    </Card>
  )
}

export default CockpitApprovals

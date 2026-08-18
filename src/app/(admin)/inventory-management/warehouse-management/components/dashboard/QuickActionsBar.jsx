'use client'

import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * QuickActionsBar — deep-links into the transactional inventory modules so the
 * dashboard doubles as an action launcher. `company` is appended to every link
 * so the destination lands on the right company scope.
 */
const buildActions = (companyQS) => [
  { label: 'Receive Goods (GRN)', icon: 'solar:box-broken', href: `/inventory-management/manage-meterials-received${companyQS}`, variant: 'primary' },
  { label: 'Issue Material', icon: 'solar:export-broken', href: `/inventory-management/material-issue${companyQS}`, variant: 'danger' },
  { label: 'Stock Transfer', icon: 'solar:transfer-horizontal-broken', href: `/inventory-management/stock-transfer${companyQS}`, variant: 'info' },
  { label: 'Stock Adjustment', icon: 'solar:tuning-2-broken', href: `/inventory-management/stock-adjustment${companyQS}`, variant: 'warning' },
  { label: 'Opening Stock', icon: 'solar:inbox-in-broken', href: `/inventory-management/opening-stock${companyQS}`, variant: 'secondary' },
  { label: 'Stock & Ledger', icon: 'solar:clipboard-list-broken', href: `/inventory-management/stock-management${companyQS}`, variant: 'success' },
]

const QuickActionsBar = ({ company = '', title = 'Quick Actions' }) => {
  const companyQS = company ? `?company=${company}` : ''
  const actions = buildActions(companyQS)

  return (
    <Card className="border shadow-none rounded-4">
      <CardBody className="p-3">
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:bolt-broken" className="text-primary fs-20" />
          <h5 className="card-title fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>{title}</h5>
        </div>
        <div className="d-flex flex-column flex-sm-row flex-wrap gap-2">
          {actions.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className={`btn btn-sm btn-soft-${a.variant} d-inline-flex align-items-center justify-content-center justify-content-sm-start gap-2 rounded-3 px-3 py-2`}
            >
              <IconifyIcon icon={a.icon} className="fs-16" />
              <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>{a.label}</span>
            </Link>
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

export default QuickActionsBar

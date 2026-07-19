'use client'

import React from 'react'
import { Card, CardBody } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CockpitQuickLinks = () => {
  const links = [
    {
      title: 'Portfolios & Programs',
      desc: 'Manage structures & WBS nodes',
      icon: 'solar:structure-bold-duotone',
      href: '/planning-forecasting/structure',
      color: 'primary',
    },
    {
      title: 'Executive Analytics',
      desc: 'SPI, CPI & progress curves',
      icon: 'solar:chart-2-bold-duotone',
      href: '/planning-forecasting/analytics',
      color: 'success',
    },
    {
      title: 'Construction Management',
      desc: 'Site recon, RA bills & work orders',
      icon: 'solar:shield-warning-bold-duotone',
      href: '/planning-forecasting/construction',
      color: 'info',
    },
    {
      title: 'Resource Allocation',
      desc: 'Equipment & manpower pools',
      icon: 'solar:users-group-two-rounded-bold-duotone',
      href: '/planning-forecasting/resources',
      color: 'warning',
    },
  ]

  return (
    <Card className="border shadow-sm mb-3 rounded-3">
      <CardBody className="p-3">
        <div className="d-flex align-items-center gap-2 mb-3">
          <div className="bg-primary-subtle text-primary p-1.5 rounded-2 d-flex align-items-center justify-content-center">
            <IconifyIcon icon="solar:widget-3-bold-duotone" className="fs-16" />
          </div>
          <span className="fw-bold fs-14 text-dark">Planning Suite Navigation</span>
        </div>

        <div className="d-flex flex-column gap-2">
          {links.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="d-flex align-items-center justify-content-between p-2 px-3 rounded-2 border border-light-subtle bg-light bg-opacity-50 text-decoration-none hover-bg-light transition-all mb-1"
              style={{ transition: 'all 0.2s ease' }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className={`bg-${item.color}-subtle text-${item.color} rounded-2 d-flex align-items-center justify-content-center flex-shrink-0`}
                  style={{
 width: '36px',
height: '36px' 
}}
                >
                  <IconifyIcon icon={item.icon} className="fs-18" />
                </div>
                <div>
                  <div className="fw-semibold text-dark fs-13 lh-sm mb-0.5">{item.title}</div>
                  <div className="text-muted fs-12">{item.desc}</div>
                </div>
              </div>
              <IconifyIcon icon="solar:alt-arrow-right-linear" className="text-muted fs-14 ms-2 flex-shrink-0" />
            </Link>
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

export default CockpitQuickLinks

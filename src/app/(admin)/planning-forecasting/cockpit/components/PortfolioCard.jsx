'use client'

import React, { useState } from 'react'
import { Card, CardBody, Button, ProgressBar } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RagChip from '@/components/planning/RagChip'
import StatusBadge from '@/components/planning/StatusBadge'

const PortfolioCard = ({ portfolioItem, viewMode = 'grid' }) => {
  const [hover, setHover] = useState(false)
  const { portfolio = {}, health, rag } = portfolioItem || {}

  const totalProjects = rag ? (rag.green || 0) + (rag.amber || 0) + (rag.red || 0) + (rag.unknown || 0) : 0
  const greenPct = totalProjects > 0 ? ((rag?.green || 0) / totalProjects) * 100 : 0
  const amberPct = totalProjects > 0 ? ((rag?.amber || 0) / totalProjects) * 100 : 0
  const redPct = totalProjects > 0 ? ((rag?.red || 0) / totalProjects) * 100 : 0
  const unknownPct = totalProjects > 0 ? ((rag?.unknown || 0) / totalProjects) * 100 : 100

  const targetUrl = `/planning-forecasting/structure?portfolio_id=${portfolio.id}`

  if (viewMode === 'list') {
    return (
      <Card
        className="border mb-3 transition-all shadow-sm rounded-3"
        style={{
          transition: 'all 0.2s ease-in-out',
          borderColor: hover ? 'var(--bs-primary-border-subtle)' : undefined,
          backgroundColor: hover ? 'rgba(var(--bs-primary-rgb), 0.01)' : '#ffffff',
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <CardBody className="p-3">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center gap-3">
              <div
                className="bg-primary-subtle text-primary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:folder-with-files-bold-duotone" className="fs-20" />
              </div>
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                  <Link href={targetUrl} className="fw-bold text-dark text-decoration-none fs-14 hover-primary">
                    {portfolio.name}
                  </Link>
                  {portfolio.code && (
                    <span className="badge bg-light text-muted border font-monospace px-2 py-0.5 rounded" style={{ fontSize: '10px' }}>
                      {portfolio.code}
                    </span>
                  )}
                </div>
                <div className="d-flex align-items-center gap-3">
                  <StatusBadge value={portfolio.status} status_display={portfolio.status_display} />
                  {portfolio.owner_name && (
                    <span className="text-muted small d-inline-flex align-items-center gap-1" style={{ fontSize: '12px' }}>
                      <IconifyIcon icon="solar:user-linear" className="fs-13 text-secondary" />
                      {portfolio.owner_name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-3">
              <div className="text-end d-none d-sm-block me-1">
                <RagChip level={health} size="sm" />
              </div>

              <Link href={targetUrl} passHref>
                <Button variant="outline-primary" size="sm" className="d-inline-flex align-items-center gap-1.5 py-1 px-3 rounded-2">
                  <span className="fs-12 fw-semibold">View</span>
                  <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-13" />
                </Button>
              </Link>
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <Card
      className="border transition-all shadow-sm rounded-3 h-100"
      style={{
        transition: 'all 0.22s ease-in-out',
        transform: hover ? 'translateY(-2px)' : 'none',
        boxShadow: hover ? '0 8px 20px -4px rgba(0,0,0,0.08)' : undefined,
        borderColor: hover ? 'rgba(var(--bs-primary-rgb), 0.35)' : undefined,
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardBody className="p-3 d-flex flex-column justify-content-between">
        <div>
          {/* Header row: Icon, Name + Code Badge side-by-side, RAG Badge */}
          <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
            <div className="d-flex align-items-center gap-3 flex-grow-1 min-w-0">
              <div
                className="bg-primary-subtle text-primary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '38px',
height: '38px' 
}}
              >
                <IconifyIcon icon="solar:folder-with-files-bold-duotone" className="fs-18" />
              </div>
              <div className="flex-grow-1 min-w-0">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <Link
                    href={targetUrl}
                    className="fw-bold text-dark text-decoration-none fs-14 hover-primary text-truncate"
                    title={portfolio.name}
                  >
                    {portfolio.name}
                  </Link>
                  {portfolio.code && (
                    <span className="badge bg-light text-muted border font-monospace px-2 py-0.5 rounded flex-shrink-0" style={{ fontSize: '10px' }}>
                      {portfolio.code}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex-shrink-0">
              <RagChip level={health} />
            </div>
          </div>

          {/* Status & Owner Bar with clear vertical margins */}
          <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 rounded-2 bg-light bg-opacity-70 border border-light-subtle my-3">
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted fs-11">Status:</span>
              <StatusBadge value={portfolio.status} status_display={portfolio.status_display} />
            </div>

            {portfolio.owner_name ? (
              <div className="d-flex align-items-center gap-1.5 text-muted fs-11" title="Portfolio Manager">
                <IconifyIcon icon="solar:user-circle-bold-duotone" className="fs-14 text-primary" />
                <span className="fw-medium text-dark text-truncate" style={{ maxWidth: '130px' }}>
                  {portfolio.owner_name}
                </span>
              </div>
            ) : (
              <span className="text-muted fs-11 italic">Unassigned</span>
            )}
          </div>

          {/* Project Rollup Breakdown */}
          <div className="mt-3 mb-2">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted fw-semibold text-uppercase" style={{
 fontSize: '0.68rem',
letterSpacing: '0.04em' 
}}>
                Project Rollup Breakdown
              </span>
              <span className="fw-bold text-dark" style={{ fontSize: '0.72rem' }}>
                {totalProjects} {totalProjects === 1 ? 'Project' : 'Projects'}
              </span>
            </div>

            {/* Progress Bar with generous gap */}
            <div className="my-2">
              <ProgressBar className="rounded-pill" style={{ height: '6px' }}>
                <ProgressBar variant="success" now={greenPct} key={1} title={`On Track: ${rag?.green || 0}`} />
                <ProgressBar variant="warning" now={amberPct} key={2} title={`At Risk: ${rag?.amber || 0}`} />
                <ProgressBar variant="danger" now={redPct} key={3} title={`Critical: ${rag?.red || 0}`} />
                <ProgressBar variant="secondary" now={unknownPct} key={4} title={`Draft/Unknown: ${rag?.unknown || 0}`} />
              </ProgressBar>
            </div>

            {rag && totalProjects > 0 && (
              <div className="d-flex align-items-center justify-content-between mt-2 text-muted" style={{ fontSize: '0.68rem' }}>
                <span className="text-success fw-medium">● {rag.green || 0} On Track</span>
                <span className="text-warning fw-medium">● {rag.amber || 0} At Risk</span>
                <span className="text-danger fw-medium">● {rag.red || 0} Critical</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Link */}
        <div className="pt-2 mt-3 border-top d-flex align-items-center justify-content-between">
          <span className="text-muted" style={{ fontSize: '0.72rem' }}>
            ID: <code className="text-secondary font-monospace">{portfolio.id ? String(portfolio.id).slice(0, 8) : '—'}</code>
          </span>
          <Link href={targetUrl} passHref>
            <Button
              variant="link"
              size="sm"
              className="p-0 text-primary fw-semibold d-inline-flex align-items-center gap-1 text-decoration-none fs-12"
            >
              <span>Explore</span>
              <IconifyIcon icon="solar:arrow-right-linear" className="fs-13" />
            </Button>
          </Link>
        </div>
      </CardBody>
    </Card>
  )
}

export default PortfolioCard

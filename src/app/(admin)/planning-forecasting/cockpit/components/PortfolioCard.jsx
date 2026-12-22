'use client'

import React, { useState } from 'react'
import { Card, CardBody, ProgressBar } from 'react-bootstrap'
import Link from 'next/link'
import RagChip from '@/components/planning/RagChip'
import { indexTone, fmtIndex, fmtMoney } from '@/components/planning/planningFormat'
import { AppButton, IconifyIcon, StatusBadge } from '@/core'


const PortfolioCard = ({ portfolioItem, viewMode = 'grid', stretch = true }) => {
  const [hover, setHover] = useState(false)
  const { portfolio = {}, health, rag, headline = {}, programCount } = portfolioItem || {}

  const spi = headline?.spi
  const cpi = headline?.cpi
  const vac = headline?.vac
  const slip = headline?.slip_days
  const milestonesDue = headline?.milestones_due
  const milestonesHit = headline?.milestones_hit
  const attention = [
    Number(headline?.high_critical_risks ?? 0),
    Number(headline?.open_issues ?? 0),
    Number(headline?.open_defects ?? 0),
  ]
  const hasHeadline = [spi, cpi, vac, slip].some((v) => v !== null && v !== undefined)
  const ragVariant = { green: 'success', amber: 'warning', red: 'danger' }[health] || 'secondary'

  const greenCount = rag?.green ?? 0
  const amberCount = rag?.amber ?? 0
  const redCount = rag?.red ?? 0
  const unknownCount = rag?.unknown ?? 0
  const totalProjects = rag ? greenCount + amberCount + redCount + unknownCount : 0
  const greenPct = totalProjects > 0 ? (greenCount / totalProjects) * 100 : 0
  const amberPct = totalProjects > 0 ? (amberCount / totalProjects) * 100 : 0
  const redPct = totalProjects > 0 ? (redCount / totalProjects) * 100 : 0
  const unknownPct = totalProjects > 0 ? (unknownCount / totalProjects) * 100 : 100

  // Land on the hierarchy tab with this portfolio preselected, rather than
  // the bare Structure page where the user has to find it again.
  const targetUrl = `/planning-forecasting/structure?tab=hierarchy&portfolio_id=${portfolio.id}`

  if (viewMode === 'list') {
    return (
      <Card
        className="border mb-3 transition-all shadow-sm rounded-3"
        style={{
          transition: 'all 0.2s ease-in-out',
          borderColor: hover ? 'var(--bs-primary-border-subtle)' : undefined,
          backgroundColor: hover ? 'rgba(var(--bs-primary-rgb), 0.04)' : 'var(--bs-card-bg)',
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
                <AppButton variant="outline-primary" size="sm" className="gap-1.5 py-1 px-3 rounded-2" style={{ height: 'auto' }}>
                  <span className="fs-12 fw-semibold">View</span>
                  <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-13" />
                </AppButton>
              </Link>
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <Card
      // No `border` utility here: Bootstrap's `.border` is `!important`, which
      // silently beat the RAG edge below.
      className={`shadow-sm rounded-3 ${stretch ? 'h-100' : ''}`}
      style={{
        transition: 'all 0.22s ease-in-out',
        transform: hover ? 'translateY(-2px)' : 'none',
        boxShadow: hover ? '0 8px 20px -4px rgba(0,0,0,0.08)' : undefined,
        // Longhand only. The `border` shorthand used to sit beside the
        // `borderLeft` below, and React warns about exactly this pair: on a
        // rerender it rewrites the shorthand, which resets every edge, so the
        // RAG stripe dropped back to a plain 1px border as the card was
        // hovered.
        borderStyle: 'solid',
        borderWidth: '1px',
        borderColor: hover ? 'rgba(var(--bs-primary-rgb), 0.35)' : 'var(--bs-border-color)',
        // RAG down the edge: the health of a wall of cards is readable without
        // hunting for each chip.
        borderLeftWidth: '4px',
        borderLeftColor: `var(--bs-${ragVariant})`,
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardBody className="p-3 d-flex flex-column gap-0">
        <div>
          {/* Header row: Icon, Name + Code Badge side-by-side, RAG Badge */}
          <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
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
          <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 rounded-2 bg-light bg-opacity-70 border border-light-subtle my-2">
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

          {/* Performance at a glance — the numbers a portfolio owner acts on.
              Two index readings + the money/schedule consequence of each. */}
          {hasHeadline && (
            <div className="row g-2 my-2">
              <div className="col-6">
                <div className="border rounded-2 px-2 py-2 h-100">
                  <div className="d-flex align-items-center justify-content-between gap-1">
                    <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem', letterSpacing: '0.04em' }}>
                      Schedule (SPI)
                    </span>
                    <span className={`badge bg-${indexTone(spi)}-subtle text-${indexTone(spi)} fw-bold`} style={{ fontSize: '0.7rem' }}>
                      {fmtIndex(spi)}
                    </span>
                  </div>
                  <div className="text-muted mt-1" style={{ fontSize: '0.66rem' }}>
                    {Number.isFinite(Number(slip)) && Number(slip) !== 0
                      ? `${Number(slip) > 0 ? '+' : ''}${slip} d vs baseline`
                      : 'On baseline'}
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="border rounded-2 px-2 py-2 h-100">
                  <div className="d-flex align-items-center justify-content-between gap-1">
                    <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem', letterSpacing: '0.04em' }}>
                      Cost (CPI)
                    </span>
                    <span className={`badge bg-${indexTone(cpi)}-subtle text-${indexTone(cpi)} fw-bold`} style={{ fontSize: '0.7rem' }}>
                      {fmtIndex(cpi)}
                    </span>
                  </div>
                  <div className="text-muted mt-1" style={{ fontSize: '0.66rem' }}>
                    {Number.isFinite(Number(vac))
                      ? `${Number(vac) < 0 ? 'Over' : 'Under'} by ${fmtMoney(Math.abs(Number(vac)))}`
                      : 'No forecast yet'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* What needs a person: only rendered when there is something to chase. */}
          {(attention.some((n) => n > 0) || Number.isFinite(Number(milestonesDue))) && (
            <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
              {attention[0] > 0 && (
                <span className="badge bg-danger-subtle text-danger d-inline-flex align-items-center gap-1" style={{ fontSize: '0.66rem' }}>
                  <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="fs-12" />
                  {attention[0]} high risk{attention[0] > 1 ? 's' : ''}
                </span>
              )}
              {attention[1] > 0 && (
                <span className="badge bg-warning-subtle text-warning d-inline-flex align-items-center gap-1" style={{ fontSize: '0.66rem' }}>
                  <IconifyIcon icon="solar:chat-square-like-bold-duotone" className="fs-12" />
                  {attention[1]} open issue{attention[1] > 1 ? 's' : ''}
                </span>
              )}
              {attention[2] > 0 && (
                <span className="badge bg-secondary-subtle text-secondary d-inline-flex align-items-center gap-1" style={{ fontSize: '0.66rem' }}>
                  <IconifyIcon icon="solar:bug-bold-duotone" className="fs-12" />
                  {attention[2]} defect{attention[2] > 1 ? 's' : ''}
                </span>
              )}
              {Number.isFinite(Number(milestonesDue)) && Number(milestonesDue) > 0 && (
                <span className="badge bg-info-subtle text-info d-inline-flex align-items-center gap-1" style={{ fontSize: '0.66rem' }}>
                  <IconifyIcon icon="solar:flag-bold-duotone" className="fs-12" />
                  {milestonesHit ?? 0}/{milestonesDue} milestones hit
                </span>
              )}
            </div>
          )}

          {/* Project Rollup Breakdown */}
          <div className="mt-2 mb-1">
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

            <div className="my-2">
              <ProgressBar className="rounded-pill" style={{ height: '5px' }}>
                <ProgressBar variant="success" now={greenPct} key={1} title={`On Track: ${greenCount}`} />
                <ProgressBar variant="warning" now={amberPct} key={2} title={`At Risk: ${amberCount}`} />
                <ProgressBar variant="danger" now={redPct} key={3} title={`Critical: ${redCount}`} />
                <ProgressBar variant="secondary" now={unknownPct} key={4} title={`Not planned: ${unknownCount}`} />
              </ProgressBar>
            </div>

            {/* Only the buckets that actually have projects — three permanent
                counters reading "0" said nothing and spread edge to edge. */}
            {totalProjects > 0 && (
              <div className="d-flex align-items-center flex-wrap gap-3 mt-2" style={{ fontSize: '0.68rem' }}>
                {[
                  ['success', 'On Track', rag?.green],
                  ['warning', 'At Risk', rag?.amber],
                  ['danger', 'Critical', rag?.red],
                  ['secondary', 'Not Planned', rag?.unknown],
                ].filter(([, , n]) => Number(n) > 0).map(([tone, label, n]) => (
                  <span key={label} className={`text-${tone} fw-semibold d-inline-flex align-items-center gap-1`}>
                    <span style={{ fontSize: '0.7rem' }}>●</span>{n} {label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Link */}
        <div className="pt-2 mt-2 border-top d-flex align-items-center justify-content-between">
          <span className="text-muted d-inline-flex align-items-center gap-2" style={{ fontSize: '0.72rem' }}>
            <span className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:layers-minimalistic-bold-duotone" className="fs-13 text-secondary" />
              {programCount ?? 0} programme{programCount === 1 ? '' : 's'}
            </span>
            {portfolioItem?.asOfDate && (
              <span className="d-none d-sm-inline-flex align-items-center gap-1" title="Health last computed">
                <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-13 text-secondary" />
                {portfolioItem.asOfDate}
              </span>
            )}
          </span>
          <Link href={targetUrl} passHref>
            <AppButton
              variant="link"
              size="sm"
              className="p-0 text-primary fw-semibold text-decoration-none fs-12"
              style={{ height: 'auto' }}
            >
              <span>Explore</span>
              <IconifyIcon icon="solar:arrow-right-linear" className="fs-13" />
            </AppButton>
          </Link>
        </div>
      </CardBody>
    </Card>
  )
}

export default PortfolioCard

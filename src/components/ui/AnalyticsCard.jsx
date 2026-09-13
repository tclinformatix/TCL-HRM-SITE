'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * AnalyticsCard
 * 
 * A premium global shell component for displaying dashboard analytics.
 * Standardizes styling, icons, headers, dividers, custom scrollbars,
 * border-left accent highlights, and flex layout containers across cards.
 */
const AnalyticsCard = ({
  title,
  value,
  subtext,
  icon,
  borderVariant = 'primary', // 'primary', 'success', 'purple', 'danger', 'warning'
  iconBgClass = 'bg-primary-subtle text-primary',
  sectionTitle,
  sectionIcon,
  sectionBadgeText,
  sectionBadgeBg = 'primary',
  children
}) => {
  const badgeColor = sectionBadgeBg === 'purple' ? 'purple' : sectionBadgeBg

  return (
    <Card className={`border shadow-sm h-100 unified-stat-card border-${borderVariant}-subtle`}>
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className={`text-${borderVariant === 'purple' ? 'purple' : borderVariant} small mb-1 fw-bold uppercase-tracking text-uppercase`}>
              {title}
            </p>
            <h3 className="mb-0 fw-bold text-body-emphasis fs-24">
              {value}
            </h3>
          </div>
          <div className={`kpi-icon-wrapper rounded-3 flex-centered shadow-sm ${iconBgClass}`}>
            <IconifyIcon icon={icon} className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            {subtext}
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        {(sectionTitle || sectionBadgeText) && (
          <div className="d-flex align-items-center justify-content-between mb-2">
            <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
              {sectionIcon && <IconifyIcon icon={sectionIcon} className={`text-${borderVariant === 'purple' ? 'purple' : borderVariant} fs-14`} />}
              {sectionTitle}
            </small>
            {sectionBadgeText && (
              <span className={`badge badge-soft-${badgeColor} border border-${badgeColor === 'purple' ? 'purple' : badgeColor} border-opacity-25 rounded-pill fs-10 px-2 py-0.5`}>
                {sectionBadgeText}
              </span>
            )}
          </div>
        )}

        {/* Scrollable breakdown list */}
        <div className="breakdown-scroll-container scrollbar-slim flex-grow-1">
          {children}
        </div>
      </CardBody>
    </Card>
  )
}

export default AnalyticsCard

'use client';

import React, { useState } from 'react';
import { Badge, Collapse, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

/**
 * FormSection
 *
 * Reusable visual grouping block for multi-section declarative and custom RHF forms.
 * Provides consistent section headers, optional icons/badges, optional collapse toggle,
 * and responsive Bootstrap grid wrapper.
 */
export default function FormSection({
  title,
  subtitle,
  icon,
  badge,
  badgeVariant = 'secondary',
  headerRight = null,
  collapsible = false,
  defaultOpen = true,
  rowClassName = 'g-3',
  wrapRow = true,
  bordered = true,
  className = '',
  guideId,
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);

  const hasHeader = Boolean(title || subtitle || icon || badge || headerRight || collapsible);

  const content = wrapRow ? <Row className={rowClassName}>{children}</Row> : children;

  return (
    <div
      className={`form-section ${bordered ? 'border rounded p-3 bg-body' : ''} ${className}`.trim()}
      {...guideAnchor(guideId)}
    >
      {hasHeader && (
        <div
          className={`d-flex align-items-center justify-content-between gap-2 ${
            open ? 'mb-3 pb-2 border-bottom' : ''
          }`}
          role={collapsible ? 'button' : undefined}
          tabIndex={collapsible ? 0 : undefined}
          onClick={collapsible ? () => setOpen((prev) => !prev) : undefined}
          onKeyDown={
            collapsible
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setOpen((prev) => !prev);
                  }
                }
              : undefined
          }
          style={collapsible ? { cursor: 'pointer' } : undefined}
        >
          <div className="d-flex align-items-center gap-2 min-w-0">
            {icon && <IconifyIcon icon={icon} className="text-primary fs-18 flex-shrink-0" />}
            <div className="min-w-0">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {title && <h6 className="mb-0 fw-semibold fs-14 text-body">{title}</h6>}
                {badge !== undefined && badge !== null && badge !== '' && (
                  <Badge bg={`${badgeVariant}-subtle`} className={`text-${badgeVariant} fs-11`}>
                    {badge}
                  </Badge>
                )}
              </div>
              {subtitle && <small className="text-muted d-block fs-12">{subtitle}</small>}
            </div>
          </div>

          <div
            className="d-flex align-items-center gap-2 flex-shrink-0"
            onClick={(e) => collapsible && e.stopPropagation()}
          >
            {headerRight}
            {collapsible && (
              <IconifyIcon
                icon={open ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                className="text-muted fs-16"
              />
            )}
          </div>
        </div>
      )}

      {collapsible ? (
        <Collapse in={open}>
          <div>{content}</div>
        </Collapse>
      ) : (
        content
      )}
    </div>
  );
}

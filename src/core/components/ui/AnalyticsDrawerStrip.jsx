'use client';

import React, { useState } from 'react';
import { Spinner } from 'react-bootstrap';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import KpiStrip from './KpiStrip';

/**
 * AnalyticsDrawerStrip
 *
 * Collapsible analytics strip combining AnalyticsButton + SmoothCollapse + KpiStrip
 * (or custom chart/summary children). Eliminates duplicated toggle/collapse boilerplate
 * across ERP list and detail pages.
 */
export default function AnalyticsDrawerStrip({
  items = [],
  minWidth = 150,
  open: controlledOpen,
  defaultOpen = false,
  onToggle,
  showToggle = true,
  label = 'Analytics',
  loading = false,
  className = 'mb-3',
  guideId,
  children = null,
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? Boolean(controlledOpen) : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    onToggle?.(next);
  };

  const hasContent = Boolean((Array.isArray(items) && items.length > 0) || children || loading);
  if (!hasContent && !showToggle) return null;

  return (
    <div className={`analytics-drawer-strip ${className}`.trim()}>
      {showToggle && (
        <div className="d-flex justify-content-end mb-2">
          <AnalyticsButton active={isOpen} onClick={handleToggle}>
            {label}
          </AnalyticsButton>
        </div>
      )}

      <SmoothCollapse in={isOpen}>
        <div className="pt-1">
          {loading ? (
            <div className="border rounded p-3 d-flex align-items-center justify-content-center gap-2 bg-body">
              <Spinner animation="border" size="sm" className="text-primary" />
              <span className="text-muted small">Loading analytics...</span>
            </div>
          ) : (
            <>
              {Array.isArray(items) && items.length > 0 && (
                <KpiStrip items={items} minWidth={minWidth} guideId={guideId} />
              )}
              {children}
            </>
          )}
        </div>
      </SmoothCollapse>
    </div>
  );
}

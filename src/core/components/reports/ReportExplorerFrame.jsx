'use client';

import React, { useState } from 'react';
import { Alert, Badge, Card, CardBody, CardHeader, Collapse, Spinner } from 'react-bootstrap';
import BackButton from '@/components/ui/BackButton';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import KpiStrip from '../ui/KpiStrip';
import { guideAnchor } from '@/guidance/anchor';

/**
 * ReportExplorerFrame (Architecture C — Interactive Report & Drill-Down Explorer Shell)
 *
 * Provides a consistent layout for interactive report explorers and ledger drill-downs
 * (Accounting explorers & General Ledger, Inventory explorers, Planning Analytics):
 * - Header bar with optional Back navigation, title/subtitle/icon/badge, Refresh, PDF/Excel exports
 * - Optional collapsible Filter panel with active count badge and Reset button
 * - Optional KpiStrip summary metrics bar
 * - Unified Loading, Error (with Retry), Empty, and Main content body states
 */
export default function ReportExplorerFrame({
  title,
  subtitle,
  icon = 'solar:chart-2-broken',
  badge,
  badgeVariant = 'primary',
  backUrl,
  onBack,
  onRefresh,
  refreshing = false,
  onExportPdf,
  onExportExcel,
  exporting = null,
  headerActions = null,
  filters = null,
  filterTitle = 'Report Filters',
  activeFilterCount = 0,
  onResetFilters,
  defaultFiltersOpen = true,
  kpis = [],
  kpiMinWidth = 160,
  loading = false,
  error = null,
  onRetry,
  empty = false,
  emptyTitle = 'No Report Data',
  emptyMessage = 'Adjust your filters and run the report to view results.',
  emptyIcon = 'solar:document-text-broken',
  footer = null,
  guideId,
  className = '',
  children,
}) {
  const [filtersOpen, setFiltersOpen] = useState(defaultFiltersOpen);

  const showBack = Boolean(backUrl || typeof onBack === 'function');
  const errorMessage =
    typeof error === 'string' ? error : error?.message || error?.detail || '';

  return (
    <div className={`report-explorer-frame d-flex flex-column gap-3 ${className}`.trim()} {...guideAnchor(guideId)}>
      {/* 1. Explorer Header Card */}
      <Card className="border shadow-none mb-0">
        <CardHeader className="py-2.5 px-3 bg-transparent border-bottom-0 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            {showBack && (
              <BackButton
                fallbackUrl={typeof backUrl === 'string' ? backUrl : undefined}
                onClick={typeof onBack === 'function' ? onBack : undefined}
              />
            )}
            {icon && <IconifyIcon icon={icon} className="text-primary fs-20 flex-shrink-0" />}
            <div className="min-w-0">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {title && <h5 className="mb-0 fw-bold text-body fs-16">{title}</h5>}
                {badge !== undefined && badge !== null && badge !== '' && (
                  <Badge bg={`${badgeVariant}-subtle`} className={`text-${badgeVariant} fs-11`}>
                    {badge}
                  </Badge>
                )}
              </div>
              {subtitle && <small className="text-muted d-block fs-12">{subtitle}</small>}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            {headerActions}

            {typeof onRefresh === 'function' && (
              <AppButton
                size="sm"
                variant="outline-secondary"
                icon="solar:refresh-broken"
                onClick={onRefresh}
                disabled={refreshing || loading}
              >
                Refresh
              </AppButton>
            )}

            {typeof onExportPdf === 'function' && (
              <AppButton
                size="sm"
                variant="soft-danger"
                icon="solar:file-text-broken"
                onClick={onExportPdf}
                disabled={Boolean(exporting) || loading}
              >
                {exporting === 'pdf' ? 'Exporting...' : 'PDF'}
              </AppButton>
            )}

            {typeof onExportExcel === 'function' && (
              <AppButton
                size="sm"
                variant="soft-success"
                icon="solar:file-download-broken"
                onClick={onExportExcel}
                disabled={Boolean(exporting) || loading}
              >
                {exporting === 'excel' ? 'Exporting...' : 'Excel'}
              </AppButton>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* 2. Collapsible Filter Panel */}
      {filters && (
        <Card className="border shadow-none mb-0">
          <CardHeader
            className="py-2 px-3 bg-light-subtle d-flex align-items-center justify-content-between cursor-pointer"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="text-primary fs-15" />
              <span className="fw-semibold fs-13 text-body">{filterTitle}</span>
              {activeFilterCount > 0 && (
                <Badge bg="primary" pill className="fs-10">
                  {activeFilterCount}
                </Badge>
              )}
            </div>
            <div className="d-flex align-items-center gap-2" onClick={(e) => e.stopPropagation()}>
              {typeof onResetFilters === 'function' && activeFilterCount > 0 && (
                <button
                  type="button"
                  className="btn btn-link btn-sm text-danger p-0 text-decoration-none fs-12"
                  onClick={onResetFilters}
                >
                  Reset
                </button>
              )}
              <IconifyIcon
                icon={filtersOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                className="text-muted fs-15"
              />
            </div>
          </CardHeader>
          <Collapse in={filtersOpen}>
            <div>
              <CardBody className="p-3">{filters}</CardBody>
            </div>
          </Collapse>
        </Card>
      )}

      {/* 3. Summary KPI Strip */}
      {Array.isArray(kpis) && kpis.length > 0 && (
        <KpiStrip items={kpis} minWidth={kpiMinWidth} />
      )}

      {/* 4. Error Banner */}
      {errorMessage && (
        <Alert variant="danger" className="mb-0 d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
            <span className="fs-13">{errorMessage}</span>
          </div>
          {typeof (onRetry || onRefresh) === 'function' && (
            <AppButton size="sm" variant="outline-danger" onClick={onRetry || onRefresh}>
              Retry
            </AppButton>
          )}
        </Alert>
      )}

      {/* 5. Main Explorer Body */}
      {loading ? (
        <Card className="border shadow-none mb-0">
          <CardBody className="py-5 text-center">
            <Spinner animation="border" size="sm" className="text-primary me-2" />
            <span className="text-muted fs-13">Loading report data...</span>
          </CardBody>
        </Card>
      ) : empty ? (
        <Card className="border shadow-none mb-0">
          <CardBody className="py-5 text-center">
            <IconifyIcon icon={emptyIcon} className="text-muted fs-36 mb-2 d-block mx-auto opacity-50" />
            <h6 className="fw-semibold text-body mb-1">{emptyTitle}</h6>
            <p className="text-muted fs-13 mb-0">{emptyMessage}</p>
          </CardBody>
        </Card>
      ) : (
        children
      )}

      {/* 6. Optional Footer */}
      {footer}
    </div>
  );
}

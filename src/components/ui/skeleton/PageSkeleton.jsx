'use client';

import React from 'react';
import { Col, Row, Card, CardBody, CardHeader } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Skeleton from './Skeleton';
import { TableSkeletonRows } from './TableSkeleton';

/**
 * FilterContainerSkeleton
 * Exact pixel-perfect match for FilterContainer & FilterActionButtons
 */
export const FilterContainerSkeleton = ({
  filterCount = 2,
  showCreateButton = true,
}) => {
  return (
    <div className="w-100 mb-3">
      <Card className="mb-0 border">
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16 text-muted" />
            <span className="text-dark fs-14 fw-medium">Filters</span>
            <Skeleton variant="pill" width={20} height={18} />
          </span>
          <Skeleton variant="circular" width={16} height={16} />
        </CardHeader>
        <CardBody className="p-3 pt-2">
          <Row className="align-items-end g-2">
            {Array.from({ length: filterCount }).map((_, idx) => (
              <Col key={idx} xs={12} xl={3} lg={4} md={6}>
                <Skeleton variant="text-sm" width={60} height={11} className="mb-1 d-block" />
                <Skeleton variant="input" height={38} rounded={6} />
              </Col>
            ))}
          </Row>
        </CardBody>
      </Card>

      {/* Filter Actions Row (Matching FilterContainer actions layout & spacing) */}
      {showCreateButton ? (
        <div className="w-100 bg-transparent mt-2 mb-3 d-flex align-items-center justify-content-end gap-2">
          <Skeleton variant="button" width={190} height={36} rounded={6} />
        </div>
      ) : (
        <div className="mb-3" />
      )}
    </div>
  );
};

/**
 * SmartTableSkeleton
 * Exact pixel-perfect match for SmartTableSection
 */
export const SmartTableSkeleton = ({
  title = '',
  rows = 6,
  columns = 5,
  showSerial = true,
  hasActions = true,
}) => {
  const colCount = typeof columns === 'number' ? columns : columns.length || 5;

  return (
    <Card className="mb-3 border-0 shadow-sm smart-table-section-animate">
      <CardHeader className="py-2 border-bottom bg-transparent">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <Skeleton variant="circular" width={22} height={22} />
            <Skeleton variant="heading" width={title ? 180 : 140} height={18} />
            <Skeleton variant="pill" width={28} height={18} />
          </div>

          <div className="d-flex align-items-center gap-2">
            <Skeleton variant="input" width={260} height={34} rounded={6} />
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-2 p-sm-3">
        <div className="w-100 overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle text-nowrap table-bordered mb-0">
              <thead className="bg-light-subtle">
                <tr>
                  {showSerial && <th style={{ width: 40, minWidth: 40 }}>#</th>}
                  {Array.from({ length: colCount }).map((_, i) => (
                    <th key={i}>
                      <Skeleton variant="text" width={`${Math.max(50, 100 - i * 12)}px`} height={12} />
                    </th>
                  ))}
                  {hasActions && (
                    <th className="sticky-action-header text-end pe-3" style={{ width: 72 }}>
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                <TableSkeletonRows
                  rows={rows}
                  columns={Array.isArray(columns) ? columns : Array.from({ length: colCount }).map(() => ({}))}
                  showSerial={showSerial}
                  hasActions={hasActions}
                />
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Bar Skeleton */}
        <div className="mt-3 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2">
          <Skeleton variant="pill" width={120} height={28} />
          <Skeleton variant="rectangular" width={210} height={32} rounded={6} />
        </div>
      </CardBody>
    </Card>
  );
};

/**
 * PageSkeleton Component
 * Full listing page skeleton
 */
export const PageSkeleton = ({
  title = '',
  subName = '',
  showFilters = true,
  tableRows = 6,
  columns = 5,
}) => {
  return (
    <div className="page-skeleton-animate">
      {/* 1. Page Title Box */}
      <Row>
        <Col xs={12}>
          <div className="page-title-box">
            <h4 className="mb-0 fw-semibold">
              <Skeleton variant="heading" width={title ? 220 : 180} height={22} />
            </h4>
          </div>
        </Col>
      </Row>

      {/* 2. Main Content Grid */}
      <Row>
        <Col xl={12}>
          {showFilters && <FilterContainerSkeleton filterCount={3} />}
          <SmartTableSkeleton
            title={title}
            rows={tableRows}
            columns={columns}
          />
        </Col>
      </Row>
    </div>
  );
};

export default PageSkeleton;

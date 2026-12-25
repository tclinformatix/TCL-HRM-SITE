'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import Skeleton from './Skeleton';

/**
 * DetailsHeaderSkeleton
 * Exact pixel-perfect match for DetailsPageHeader
 */
export const DetailsHeaderSkeleton = ({
  title = '',
  hasWorkflow = true,
}) => {
  return (
    <Row className="mb-3">
      <Col xs={12}>
        <div className="page-title-box details-header-box pb-0 mb-3">
          <div className="details-header-inner">
            <div className="details-header-left">
              <div className="details-header-back">
                <Skeleton variant="rectangular" width={72} height={32} rounded={6} />
              </div>
              <div className="details-header-main">
                <div className="details-header-title-row">
                  <h4 className="details-header-title mb-1 fw-bold w-100" style={{ maxWidth: '240px' }}>
                    <Skeleton variant="heading" width="100%" height={22} />
                  </h4>
                  {hasWorkflow && (
                    <div className="details-header-meta">
                      <Skeleton variant="pill" width={78} height={24} />
                    </div>
                  )}
                </div>
                <p className="details-header-subtitle text-muted mb-0 fs-13 w-100" style={{ maxWidth: '280px' }}>
                  <Skeleton variant="text-sm" width="100%" height={12} />
                </p>
              </div>
            </div>

            <div className="details-header-actions">
              <Skeleton variant="button" width={105} height={34} rounded={6} />
            </div>
          </div>
        </div>
      </Col>
    </Row>
  );
};

/**
 * DetailsCardSkeleton
 * Exact pixel-perfect match for DetailsCard & DetailsField
 */
export const DetailsCardSkeleton = ({
  title = '',
  fields = 6,
  columns = 4,
  className = '',
}) => {
  const xlSize = 12 / Math.min(columns, 6);

  return (
    <Card className={`h-auto mb-3 details-card-animated ${className}`.trim()}>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between gap-2">
        <h6 className="mb-0 fw-bold">
          <Skeleton variant="heading" width={title ? 200 : 160} height={16} />
        </h6>
      </CardHeader>
      <CardBody className="p-3">
        <Row className="gy-3 gx-3">
          {Array.from({ length: fields }).map((_, i) => (
            <Col key={i} xl={xlSize} lg={4} sm={6}>
              <span className="text-dark fs-12 mb-1 d-block select-none fw-semibold">
                <Skeleton variant="text-sm" width={`${45 + (i % 3) * 15}%`} height={11} />
              </span>
              <span className="text-body-emphasis fs-13 fw-semibold d-block">
                {i % 4 === 0 ? (
                  <Skeleton variant="pill" width={75} height={20} />
                ) : (
                  <Skeleton variant="text" width={`${60 + (i % 3) * 15}%`} height={15} />
                )}
              </span>
            </Col>
          ))}
        </Row>
      </CardBody>
    </Card>
  );
};

/**
 * SignatoryCardSkeleton
 * Exact pixel-perfect match for SignatoryCard & LayerCard
 */
export const SignatoryCardSkeleton = ({ className = '' }) => {
  return (
    <Card className={`mb-3 details-card-animated ${className}`.trim()}>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between gap-2">
        <div className="d-flex align-items-center gap-2">
          <Skeleton variant="circular" width={18} height={18} />
          <h6 className="mb-0 fw-bold">
            <Skeleton variant="heading" width={140} height={16} />
          </h6>
        </div>
        <Skeleton variant="pill" width={60} height={20} />
      </CardHeader>
      <CardBody className="p-3">
        <div className="d-flex flex-column gap-3">
          {/* Layer 1 Skeleton */}
          <div className="border rounded p-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <Skeleton variant="pill" width={70} height={18} />
              <Skeleton variant="pill" width={65} height={18} />
            </div>
            <div className="d-flex align-items-center justify-content-between p-2 rounded bg-body">
              <div className="d-flex align-items-center gap-2">
                <Skeleton variant="avatar" width={32} height={32} />
                <div>
                  <Skeleton variant="text" width={110} height={13} className="mb-1 d-block" />
                  <Skeleton variant="text-sm" width={80} height={10} />
                </div>
              </div>
              <Skeleton variant="pill" width={75} height={22} />
            </div>
          </div>

          {/* Layer 2 Skeleton */}
          <div className="border rounded p-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <Skeleton variant="pill" width={70} height={18} />
              <Skeleton variant="pill" width={65} height={18} />
            </div>
            <div className="d-flex align-items-center justify-content-between p-2 rounded bg-body">
              <div className="d-flex align-items-center gap-2">
                <Skeleton variant="avatar" width={32} height={32} />
                <div>
                  <Skeleton variant="text" width={120} height={13} className="mb-1 d-block" />
                  <Skeleton variant="text-sm" width={85} height={10} />
                </div>
              </div>
              <Skeleton variant="pill" width={75} height={22} />
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

/**
 * DetailsSkeleton
 * Full record details page skeleton
 */
export const DetailsSkeleton = ({
  title = '',
  cards = 2,
  showSignatory = false,
}) => {
  return (
    <div className="details-skeleton-animate">
      {/* 1. Header */}
      <DetailsHeaderSkeleton title={title} />

      {/* 2. Main Content Layout */}
      <Row className="g-3">
        {Array.from({ length: cards }).map((_, i) => (
          <Col key={i} xl={12}>
            <DetailsCardSkeleton
              fields={i === 0 ? 8 : 6}
              columns={4}
              className="mb-0"
            />
          </Col>
        ))}

        {showSignatory && (
          <Col xl={12}>
            <SignatoryCardSkeleton className="mb-0" />
          </Col>
        )}
      </Row>
    </div>
  );
};

export default DetailsSkeleton;
